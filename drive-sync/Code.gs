/**
 * Laria Drive Sync — Google Sheets linked-folder scanner.
 * Source spreadsheet and sheet are configured below. Read-only: this script
 * reads sheet cells and Drive metadata only; it never changes Drive files.
 *
 * Run startSheetScan() once, then scanNextSheetBatch() until DONE.
 */
const CONFIG = {
  SPREADSHEET_ID: '1UVbc90Puy8cPzw8gkRZeSyzPfOXi1Q6Y5TOytY6MUKI',
  SHEET_GID: 1849925435,
  ROWS_PER_BATCH: 25,
  MAX_FILES_PER_PROJECT: 5000,
  MAX_DEPTH: 8
};
const PROP = PropertiesService.getScriptProperties();

function startSheetScan() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheets().find(s => s.getSheetId() === CONFIG.SHEET_GID);
  if (!sheet) throw new Error('Không tìm thấy sheet có gid=' + CONFIG.SHEET_GID);
  const values = sheet.getDataRange().getDisplayValues();
  if (!values.length) throw new Error('Sheet không có dữ liệu.');
  const header = detectHeader_(values);
  const startRow = header.headerRow + 1;
  PROP.setProperties({
    LARIA_SHEET_ID: String(CONFIG.SHEET_GID),
    LARIA_SHEET_NAME: sheet.getName(),
    LARIA_SHEET_START_ROW: String(startRow + 1),
    LARIA_SHEET_LAST_ROW: String(values.length),
    LARIA_SHEET_LINK_COL: String(header.linkCol),
    LARIA_SHEET_NAME_COL: String(header.nameCol),
    LARIA_SHEET_CURSOR: String(startRow + 1),
    LARIA_SHEET_DONE: '0',
    LARIA_SHEET_PROJECTS: '0',
    LARIA_SHEET_ALBUMS: '0',
    LARIA_SHEET_IMAGES: '0',
    LARIA_SHEET_VIDEOS: '0',
    LARIA_SHEET_DOCUMENTS: '0',
    LARIA_SHEET_WARNINGS: '0'
  });
  // Start automatic batch processing; no need to press Run for every batch.
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'scanNextSheetBatch').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'scanNextSheetBatch').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('scanNextSheetBatch').timeBased().everyMinutes(1).create();
  Logger.log('SHEET_READY: ' + JSON.stringify({
    spreadsheet: ss.getName(),
    sheet: sheet.getName(),
    headerRow: header.headerRow + 1,
    linkColumn: header.linkCol + 1,
    projectNameColumn: header.nameCol + 1,
    dataRows: Math.max(0, values.length - startRow),
    nextStep: 'Automatic batch scan started; check Execution log for progress.'
  }));
  scanNextSheetBatch();
}

function scanNextSheetBatch() {
  const ssId = CONFIG.SPREADSHEET_ID;
  const ss = SpreadsheetApp.openById(ssId);
  const sheet = ss.getSheets().find(s => s.getSheetId() === Number(PROP.getProperty('LARIA_SHEET_ID')));
  if (!sheet) throw new Error('Chưa chạy startSheetScan() hoặc sheet không còn tồn tại.');
  const cursor = Number(PROP.getProperty('LARIA_SHEET_CURSOR') || 0);
  const lastRow = Number(PROP.getProperty('LARIA_SHEET_LAST_ROW') || 0);
  if (!lastRow || !cursor) throw new Error('Chưa khởi tạo. Chạy startSheetScan() trước.');
  if (cursor > lastRow) {
    logSheetSummary_();
    ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'scanNextSheetBatch').forEach(t => ScriptApp.deleteTrigger(t));
    return;
  }

  const endRow = Math.min(cursor + CONFIG.ROWS_PER_BATCH - 1, lastRow);
  const lastCol = sheet.getLastColumn();
  const range = sheet.getRange(cursor, 1, endRow - cursor + 1, lastCol);
  const values = range.getDisplayValues();
  const rich = range.getRichTextValues();
  const formulas = range.getFormulas();
  const linkCol = Number(PROP.getProperty('LARIA_SHEET_LINK_COL'));
  const nameCol = Number(PROP.getProperty('LARIA_SHEET_NAME_COL'));
  let projects = 0, albums = 0, images = 0, videos = 0, documents = 0, warnings = 0;

  for (let r = 0; r < values.length; r++) {
    const row = values[r];
    let folderId = '';
    // Prefer the detected link column, then inspect other cells as a fallback.
    const candidateCols = linkCol >= 0 ? [linkCol].concat(row.map((_, i) => i).filter(i => i !== linkCol)) : row.map((_, i) => i);
    for (const col of candidateCols) {
      const url = getCellUrl_(rich[r][col], formulas[r][col], row[col]);
      const id = extractFolderIdSafe_(url);
      if (id) { folderId = id; break; }
    }
    if (!folderId) continue;

    const projectName = (nameCol >= 0 ? row[nameCol] : '') ||
      row.find(v => v && !/^https?:\/\//i.test(v)) || ('Dòng ' + (cursor + r));
    try {
      const folder = DriveApp.getFolderById(folderId);
      const stats = scanProjectTree_(folder);
      projects++;
      albums += stats.albums;
      images += stats.images;
      videos += stats.videos;
      documents += stats.documents;
      warnings += stats.warnings;
      Logger.log('PROJECT: ' + JSON.stringify({
        row: cursor + r,
        projectName: projectName,
        folderName: folder.getName(),
        folderId: folderId,
        albums: stats.albums,
        images: stats.images,
        videos: stats.videos,
        documents: stats.documents,
        warnings: stats.warnings
      }));
    } catch (err) {
      warnings++;
      Logger.log('PROJECT_ERROR: ' + JSON.stringify({
        row: cursor + r,
        projectName: projectName,
        folderId: folderId,
        error: String(err)
      }));
    }
  }

  PROP.setProperties({
    LARIA_SHEET_CURSOR: String(endRow + 1),
    LARIA_SHEET_DONE: String(Number(PROP.getProperty('LARIA_SHEET_DONE') || 0) + (endRow - cursor + 1)),
    LARIA_SHEET_PROJECTS: String(Number(PROP.getProperty('LARIA_SHEET_PROJECTS') || 0) + projects),
    LARIA_SHEET_ALBUMS: String(Number(PROP.getProperty('LARIA_SHEET_ALBUMS') || 0) + albums),
    LARIA_SHEET_IMAGES: String(Number(PROP.getProperty('LARIA_SHEET_IMAGES') || 0) + images),
    LARIA_SHEET_VIDEOS: String(Number(PROP.getProperty('LARIA_SHEET_VIDEOS') || 0) + videos),
    LARIA_SHEET_DOCUMENTS: String(Number(PROP.getProperty('LARIA_SHEET_DOCUMENTS') || 0) + documents),
    LARIA_SHEET_WARNINGS: String(Number(PROP.getProperty('LARIA_SHEET_WARNINGS') || 0) + warnings)
  });
  Logger.log('PROGRESS: ' + JSON.stringify({
    scannedRows: endRow,
    totalRows: lastRow,
    projectsFoundThisBatch: projects,
    albums: albums,
    images: images,
    videos: videos,
    documents: documents,
    warnings: warnings
  }));
  if (endRow >= lastRow) {
    logSheetSummary_();
    ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'scanNextSheetBatch').forEach(t => ScriptApp.deleteTrigger(t));
  }
  else Logger.log('NEXT: Chạy scanNextSheetBatch() lần nữa.');
}

function detectHeader_(values) {
  const max = Math.min(values.length, 20);
  for (let r = 0; r < max; r++) {
    let linkCol = -1, nameCol = -1;
    for (let c = 0; c < values[r].length; c++) {
      const h = String(values[r][c] || '').toLowerCase().trim();
      if (/(drive|folder|google|link|ảnh|hình|photo|image)/i.test(h)) linkCol = c;
      if (/(tên dự án|tên căn|địa chỉ|tên nhà|project|address|tên)/i.test(h) && nameCol < 0) nameCol = c;
    }
    if (linkCol >= 0) return { headerRow: r, linkCol: linkCol, nameCol: nameCol };
  }
  // No obvious header: search hyperlinks in every cell of each data row.
  return { headerRow: -1, linkCol: -1, nameCol: 0 };
}

function getCellUrl_(richText, formula, displayValue) {
  if (richText) {
    const direct = richText.getLinkUrl();
    if (direct) return direct;
    const runs = richText.getRuns();
    for (const run of runs) {
      const url = run.getLinkUrl();
      if (url) return url;
    }
  }
  const f = String(formula || '');
  const match = f.match(/HYPERLINK\s*\(\s*["']([^"']+)/i);
  if (match) return match[1];
  const text = String(displayValue || '').trim();
  return /^https?:\/\//i.test(text) ? text : '';
}

function extractFolderIdSafe_(url) {
  const value = String(url || '').trim();
  const marker = '/folders/';
  const folderAt = value.indexOf(marker);
  if (folderAt >= 0) {
    const tail = value.substring(folderAt + marker.length);
    const id = firstUrlPart_(tail);
    if (id) return id;
  }
  // Support Drive share links with ?id=FOLDER_ID without regex escaping.
  const queryAt = value.indexOf('id=');
  if (queryAt >= 0 && value.toLowerCase().indexOf('drive.google.com') >= 0) {
    const tail = value.substring(queryAt + 3);
    const id = firstUrlPart_(tail);
    if (id) return id;
  }
  return '';
}

function firstUrlPart_(value) {
  let end = value.length;
  const separators = ['?', '&', '#', '/'];
  separators.forEach(ch => {
    const at = value.indexOf(ch);
    if (at >= 0 && at < end) end = at;
  });
  return value.substring(0, end).trim();
}

function scanProjectTree_(root) {
  const stats = { albums: 0, images: 0, videos: 0, documents: 0, warnings: 0, files: 0 };
  scanFolderRecursive_(root, 0, stats, true);
  return stats;
}

function scanFolderRecursive_(folder, depth, stats, isProjectRoot) {
  if (depth > CONFIG.MAX_DEPTH) { stats.warnings++; return; }
  const files = folder.getFiles();
  let localImages = 0;
  while (files.hasNext()) {
    const file = files.next();
    stats.files++;
    if (stats.files > CONFIG.MAX_FILES_PER_PROJECT) { stats.warnings++; return; }
    const mime = file.getMimeType();
    if (mime.indexOf('image/') === 0) { stats.images++; localImages++; }
    else if (mime.indexOf('video/') === 0) stats.videos++;
    else stats.documents++;
  }
  if (!isProjectRoot || localImages > 0) stats.albums++;
  const children = folder.getFolders();
  while (children.hasNext()) {
    scanFolderRecursive_(children.next(), depth + 1, stats, false);
    if (stats.files > CONFIG.MAX_FILES_PER_PROJECT) return;
  }
}

function logSheetSummary_() {
  Logger.log('DONE: ' + JSON.stringify({
    sheet: PROP.getProperty('LARIA_SHEET_NAME'),
    rowsScanned: PROP.getProperty('LARIA_SHEET_DONE'),
    projectsFound: PROP.getProperty('LARIA_SHEET_PROJECTS'),
    albums: PROP.getProperty('LARIA_SHEET_ALBUMS'),
    images: PROP.getProperty('LARIA_SHEET_IMAGES'),
    videos: PROP.getProperty('LARIA_SHEET_VIDEOS'),
    documents: PROP.getProperty('LARIA_SHEET_DOCUMENTS'),
    warnings: PROP.getProperty('LARIA_SHEET_WARNINGS')
  }));
}


/** Phase 3: write a durable file-level inventory to a new tab. No uploads. */
function startManifestExport() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const source = ss.getSheets().find(s => s.getSheetId() === CONFIG.SHEET_GID);
  if (!source) throw new Error('Không tìm thấy sheet nguồn.');
  const values = source.getDataRange().getDisplayValues();
  const header = detectHeader_(values);
  const name = 'LARIA_SYNC_MANIFEST';
  let target = ss.getSheetByName(name);
  if (!target) target = ss.insertSheet(name);
  target.clearContents();
  target.getRange(1, 1, 1, 12).setValues([[
    'Source row','Project name','Project folder','Project folder ID',
    'Album name','Album path','Album folder ID','File name','File ID','MIME type','Size bytes','Modified at'
  ]]);
  target.setFrozenRows(1);
  const firstDataRow = header.headerRow + 2;
  PROP.setProperties({
    LARIA_MANIFEST_CURSOR: String(firstDataRow),
    LARIA_MANIFEST_LAST_ROW: String(values.length),
    LARIA_MANIFEST_LINK_COL: String(header.linkCol),
    LARIA_MANIFEST_NAME_COL: String(header.nameCol),
    LARIA_MANIFEST_ROWS_WRITTEN: '0',
    LARIA_MANIFEST_PROJECTS: '0',
    LARIA_MANIFEST_WARNINGS: '0'
  });
  stopManifestTrigger_();
  ScriptApp.newTrigger('exportManifestBatch').timeBased().everyMinutes(1).create();
  Logger.log('MANIFEST_READY: ' + JSON.stringify({
    sourceSheet: source.getName(), manifestSheet: name,
    sourceRows: Math.max(0, values.length - firstDataRow + 1)
  }));
  exportManifestBatch();
}

function exportManifestBatch() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const source = ss.getSheets().find(s => s.getSheetId() === CONFIG.SHEET_GID);
  const target = ss.getSheetByName('LARIA_SYNC_MANIFEST');
  if (!source || !target) throw new Error('Thiếu sheet nguồn hoặc manifest.');
  const cursor = Number(PROP.getProperty('LARIA_MANIFEST_CURSOR') || 0);
  const lastRow = Number(PROP.getProperty('LARIA_MANIFEST_LAST_ROW') || 0);
  if (!cursor || cursor > lastRow) {
    logManifestSummary_(); stopManifestTrigger_(); return;
  }
  const endRow = Math.min(cursor + 4, lastRow);
  const range = source.getRange(cursor, 1, endRow - cursor + 1, source.getLastColumn());
  const values = range.getDisplayValues();
  const rich = range.getRichTextValues();
  const formulas = range.getFormulas();
  const linkCol = Number(PROP.getProperty('LARIA_MANIFEST_LINK_COL'));
  const nameCol = Number(PROP.getProperty('LARIA_MANIFEST_NAME_COL'));
  const output = [];
  let projects = 0, warnings = 0;
  for (let r = 0; r < values.length; r++) {
    const row = values[r];
    let folderId = '';
    const cols = linkCol >= 0
      ? [linkCol].concat(row.map((_, i) => i).filter(i => i !== linkCol))
      : row.map((_, i) => i);
    for (const col of cols) {
      const id = extractFolderIdSafe_(getCellUrl_(rich[r][col], formulas[r][col], row[col]));
      if (id) { folderId = id; break; }
    }
    if (!folderId) continue;
    const projectName = (nameCol >= 0 ? row[nameCol] : '') ||
      row.find(v => v && v.trim()) || ('Dòng ' + (cursor + r));
    try {
      const root = DriveApp.getFolderById(folderId);
      const count = appendFolderManifest_(root, projectName, cursor + r, root.getName(), root.getId(), '', true, output);
      projects++;
      Logger.log('MANIFEST_PROJECT: ' + JSON.stringify({
        row: cursor + r, projectName: projectName, folderId: folderId, files: count
      }));
    } catch (err) {
      warnings++;
      Logger.log('MANIFEST_PROJECT_ERROR: ' + JSON.stringify({
        row: cursor + r, projectName: projectName, folderId: folderId, error: String(err)
      }));
    }
  }
  if (output.length) target.getRange(target.getLastRow() + 1, 1, output.length, 12).setValues(output);
  PROP.setProperties({
    LARIA_MANIFEST_CURSOR: String(endRow + 1),
    LARIA_MANIFEST_ROWS_WRITTEN: String(Number(PROP.getProperty('LARIA_MANIFEST_ROWS_WRITTEN') || 0) + output.length),
    LARIA_MANIFEST_PROJECTS: String(Number(PROP.getProperty('LARIA_MANIFEST_PROJECTS') || 0) + projects),
    LARIA_MANIFEST_WARNINGS: String(Number(PROP.getProperty('LARIA_MANIFEST_WARNINGS') || 0) + warnings)
  });
  Logger.log('MANIFEST_PROGRESS: ' + JSON.stringify({
    scannedThroughRow: endRow, totalRows: lastRow, projectsThisBatch: projects,
    manifestRowsThisBatch: output.length,
    totalManifestRows: PROP.getProperty('LARIA_MANIFEST_ROWS_WRITTEN'), warnings: warnings
  }));
  if (endRow >= lastRow) { logManifestSummary_(); stopManifestTrigger_(); }
}

function appendFolderManifest_(folder, projectName, sourceRow, projectFolderName, projectFolderId, parentPath, isRoot, output) {
  const folderName = folder.getName();
  const path = isRoot ? '' : (parentPath ? parentPath + '/' + folderName : folderName);
  const albumName = isRoot ? 'Ảnh trong thư mục chính' : folderName;
  let count = 0;
  const files = folder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    output.push([
      sourceRow, projectName, projectFolderName, projectFolderId, albumName,
      path, folder.getId(), file.getName(), file.getId(), file.getMimeType(), file.getSize(),
      file.getLastUpdated().toISOString()
    ]);
    count++;
    if (count > CONFIG.MAX_FILES_PER_PROJECT) throw new Error('Vượt giới hạn file: ' + projectFolderName);
  }
  const children = folder.getFolders();
  while (children.hasNext()) {
    count += appendFolderManifest_(children.next(), projectName, sourceRow,
      projectFolderName, projectFolderId, path, false, output);
    if (count > CONFIG.MAX_FILES_PER_PROJECT) throw new Error('Vượt giới hạn file: ' + projectFolderName);
  }
  return count;
}

function logManifestSummary_() {
  Logger.log('MANIFEST_DONE: ' + JSON.stringify({
    sheet: 'LARIA_SYNC_MANIFEST',
    projects: PROP.getProperty('LARIA_MANIFEST_PROJECTS'),
    files: PROP.getProperty('LARIA_MANIFEST_ROWS_WRITTEN'),
    warnings: PROP.getProperty('LARIA_MANIFEST_WARNINGS')
  }));
}

function stopManifestTrigger_() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'exportManifestBatch')
    .forEach(t => ScriptApp.deleteTrigger(t));
}


/**
 * One-project pilot only. Finds the first valid Drive folder link in the
 * source sheet and exports its file inventory to LARIA_PILOT_MANIFEST.
 * Read-only with respect to Drive; does not upload or change any source file.
 */
function runOneProjectPilot() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const source = ss.getSheets().find(s => s.getSheetId() === CONFIG.SHEET_GID);
  if (!source) throw new Error('Không tìm thấy sheet nguồn.');
  const values = source.getDataRange().getDisplayValues();
  const header = detectHeader_(values);
  const firstRow = header.headerRow + 1;
  const linkCol = header.linkCol;
  const nameCol = header.nameCol;
  const manifestName = 'LARIA_PILOT_MANIFEST';
  let target = ss.getSheetByName(manifestName);
  if (!target) target = ss.insertSheet(manifestName);
  target.clearContents();
  target.getRange(1, 1, 1, 12).setValues([[
    'Source row','Project name','Project folder','Project folder ID',
    'Album name','Album path','Album folder ID','File name','File ID',
    'MIME type','Size bytes','Modified at'
  ]]);
  target.setFrozenRows(1);

  for (let r = firstRow; r < values.length; r++) {
    const rowRange = source.getRange(r + 1, 1, 1, source.getLastColumn());
    const row = values[r];
    const rich = rowRange.getRichTextValues()[0];
    const formulas = rowRange.getFormulas()[0];
    const cols = linkCol >= 0
      ? [linkCol].concat(row.map((_, i) => i).filter(i => i !== linkCol))
      : row.map((_, i) => i);
    let folderId = '';
    for (const col of cols) {
      folderId = extractFolderIdSafe_(getCellUrl_(rich[col], formulas[col], row[col]));
      if (folderId) break;
    }
    if (!folderId) continue;

    const projectName = (nameCol >= 0 ? row[nameCol] : '') ||
      row.find(v => v && v.trim()) || ('Dòng ' + (r + 1));
    const folder = DriveApp.getFolderById(folderId);
    const output = [];
    const fileCount = appendFolderManifest_(
      folder, projectName, r + 1, folder.getName(), folder.getId(), '', true, output
    );
    if (output.length) target.getRange(2, 1, output.length, 12).setValues(output);
    Logger.log('PILOT_DONE: ' + JSON.stringify({
      sourceRow: r + 1, projectName: projectName, folderName: folder.getName(),
      folderId: folderId, files: fileCount,
      images: output.filter(x => String(x[9]).indexOf('image/') === 0).length,
      videos: output.filter(x => String(x[9]).indexOf('video/') === 0).length,
      albums: [...new Set(output.map(x => x[5]).filter(Boolean))].length,
      manifestSheet: manifestName,
      note: 'Metadata only. No file bytes uploaded to R2.'
    }));
    return;
  }
  throw new Error('Không tìm thấy link thư mục Drive hợp lệ trong các dòng dữ liệu.');
}

function resetSheetScan() {
  [
    'LARIA_SHEET_ID','LARIA_SHEET_NAME','LARIA_SHEET_START_ROW','LARIA_SHEET_LAST_ROW',
    'LARIA_SHEET_LINK_COL','LARIA_SHEET_NAME_COL','LARIA_SHEET_CURSOR','LARIA_SHEET_DONE',
    'LARIA_SHEET_PROJECTS','LARIA_SHEET_ALBUMS','LARIA_SHEET_IMAGES','LARIA_SHEET_VIDEOS',
    'LARIA_SHEET_DOCUMENTS','LARIA_SHEET_WARNINGS'
  ].forEach(k => PROP.deleteProperty(k));
  Logger.log('Đã reset tiến độ. Chạy startSheetScan() để bắt đầu lại.');
}
