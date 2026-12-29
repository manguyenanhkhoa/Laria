/**
 * Laria Drive Sync — phase 2: batch scanner for a parent folder.
 * Read-only: lists folder/file metadata only. It never moves, renames,
 * deletes, downloads, or publishes Drive files.
 *
 * Setup:
 * 1) Run startParentScan() and paste the URL or ID of the parent folder
 *    that directly contains the project folders.
 * 2) Run scanNextBatch() repeatedly until it reports DONE.
 * 3) Each run scans up to CONFIG.PROJECTS_PER_BATCH project folders.
 */
const CONFIG = {
  PROJECTS_PER_BATCH: 5,
  MAX_FILES_PER_PROJECT: 5000,
  MAX_DEPTH: 8
};
const PROP = PropertiesService.getScriptProperties();

function startParentScan() {
  const input = Browser.inputBox(
    'Laria Drive Sync',
    'Dán URL hoặc Folder ID của thư mục CHA chứa các thư mục dự án:',
    Browser.Buttons.OK_CANCEL
  );
  if (input === 'cancel') return;
  const parentId = extractFolderId_(input);
  const parent = DriveApp.getFolderById(parentId);
  const ids = [];
  const names = [];
  const folders = parent.getFolders();
  while (folders.hasNext()) {
    const folder = folders.next();
    ids.push(folder.getId());
    names.push(folder.getName());
  }
  if (!ids.length) throw new Error('Không tìm thấy thư mục con nào trong thư mục cha đã chọn.');
  PROP.setProperties({
    LARIA_PARENT_ID: parentId,
    LARIA_PARENT_NAME: parent.getName(),
    LARIA_PROJECT_IDS: JSON.stringify(ids),
    LARIA_PROJECT_NAMES: JSON.stringify(names),
    LARIA_CURSOR: '0',
    LARIA_TOTAL_PROJECTS: String(ids.length),
    LARIA_DONE_PROJECTS: '0',
    LARIA_TOTAL_ALBUMS: '0',
    LARIA_TOTAL_IMAGES: '0',
    LARIA_TOTAL_VIDEOS: '0',
    LARIA_TOTAL_DOCUMENTS: '0',
    LARIA_SCAN_WARNINGS: '0'
  });
  Logger.log('READY: ' + JSON.stringify({
    parent: parent.getName(),
    childFolders: ids.length,
    nextStep: 'Run scanNextBatch() repeatedly.'
  }));
}

function scanNextBatch() {
  const ids = JSON.parse(PROP.getProperty('LARIA_PROJECT_IDS') || '[]');
  const names = JSON.parse(PROP.getProperty('LARIA_PROJECT_NAMES') || '[]');
  if (!ids.length) throw new Error('Chưa khởi tạo. Hãy chạy startParentScan() trước.');
  let cursor = Number(PROP.getProperty('LARIA_CURSOR') || 0);
  if (cursor >= ids.length) {
    logFinalSummary_();
    return;
  }

  const end = Math.min(cursor + CONFIG.PROJECTS_PER_BATCH, ids.length);
  let albums = 0, images = 0, videos = 0, documents = 0, warnings = 0;
  Logger.log('BATCH: ' + (cursor + 1) + '-' + end + '/' + ids.length);

  for (let i = cursor; i < end; i++) {
    try {
      const project = DriveApp.getFolderById(ids[i]);
      const stats = scanProjectTree_(project);
      albums += stats.albums;
      images += stats.images;
      videos += stats.videos;
      documents += stats.documents;
      warnings += stats.warnings;
      Logger.log('PROJECT: ' + JSON.stringify({
        projectFolderName: names[i],
        projectFolderId: ids[i],
        albums: stats.albums,
        images: stats.images,
        videos: stats.videos,
        documents: stats.documents,
        warnings: stats.warnings
      }));
    } catch (err) {
      warnings++;
      Logger.log('PROJECT_ERROR: ' + JSON.stringify({
        projectFolderName: names[i],
        projectFolderId: ids[i],
        error: String(err)
      }));
    }
  }

  const previousCursor = cursor;
  cursor = end;
  PROP.setProperties({
    LARIA_CURSOR: String(cursor),
    LARIA_DONE_PROJECTS: String(Number(PROP.getProperty('LARIA_DONE_PROJECTS') || 0) + (end - previousCursor)),
    LARIA_TOTAL_ALBUMS: String(Number(PROP.getProperty('LARIA_TOTAL_ALBUMS') || 0) + albums),
    LARIA_TOTAL_IMAGES: String(Number(PROP.getProperty('LARIA_TOTAL_IMAGES') || 0) + images),
    LARIA_TOTAL_VIDEOS: String(Number(PROP.getProperty('LARIA_TOTAL_VIDEOS') || 0) + videos),
    LARIA_TOTAL_DOCUMENTS: String(Number(PROP.getProperty('LARIA_TOTAL_DOCUMENTS') || 0) + documents),
    LARIA_SCAN_WARNINGS: String(Number(PROP.getProperty('LARIA_SCAN_WARNINGS') || 0) + warnings)
  });
  Logger.log('PROGRESS: ' + JSON.stringify({
    parent: PROP.getProperty('LARIA_PARENT_NAME'),
    scannedProjects: cursor,
    totalProjects: ids.length,
    remaining: ids.length - cursor,
    batchAlbums: albums,
    batchImages: images,
    batchVideos: videos,
    batchDocuments: documents,
    batchWarnings: warnings
  }));
  if (cursor >= ids.length) logFinalSummary_();
  else Logger.log('NEXT: Chạy scanNextBatch() lần nữa để tiếp tục.');
}

function scanProjectTree_(root) {
  const stats = { albums: 0, images: 0, videos: 0, documents: 0, warnings: 0, files: 0 };
  scanFolderRecursive_(root, 0, stats, true);
  return stats;
}

function scanFolderRecursive_(folder, depth, stats, isProjectRoot) {
  if (depth > CONFIG.MAX_DEPTH) {
    stats.warnings++;
    Logger.log('DEPTH_WARNING: ' + folder.getName());
    return;
  }
  const files = folder.getFiles();
  let localImages = 0;
  while (files.hasNext()) {
    const file = files.next();
    stats.files++;
    if (stats.files > CONFIG.MAX_FILES_PER_PROJECT) {
      stats.warnings++;
      Logger.log('FILE_LIMIT: ' + folder.getName());
      return;
    }
    const mime = file.getMimeType();
    if (mime.indexOf('image/') === 0) {
      stats.images++;
      localImages++;
    } else if (mime.indexOf('video/') === 0) {
      stats.videos++;
    } else {
      stats.documents++;
    }
  }
  // Every folder below the project root is treated as an album.
  // Images stored directly in the project root count as a root album only if present.
  if (!isProjectRoot) stats.albums++;
  else if (localImages > 0) stats.albums++;

  const children = folder.getFolders();
  while (children.hasNext()) {
    scanFolderRecursive_(children.next(), depth + 1, stats, false);
    if (stats.files > CONFIG.MAX_FILES_PER_PROJECT) return;
  }
}

function logFinalSummary_() {
  Logger.log('DONE: ' + JSON.stringify({
    parent: PROP.getProperty('LARIA_PARENT_NAME'),
    projects: PROP.getProperty('LARIA_TOTAL_PROJECTS'),
    albums: PROP.getProperty('LARIA_TOTAL_ALBUMS'),
    images: PROP.getProperty('LARIA_TOTAL_IMAGES'),
    videos: PROP.getProperty('LARIA_TOTAL_VIDEOS'),
    documents: PROP.getProperty('LARIA_TOTAL_DOCUMENTS'),
    warnings: PROP.getProperty('LARIA_SCAN_WARNINGS')
  }));
}

function resetParentScan() {
  [
    'LARIA_PARENT_ID','LARIA_PARENT_NAME','LARIA_PROJECT_IDS','LARIA_PROJECT_NAMES',
    'LARIA_CURSOR','LARIA_TOTAL_PROJECTS','LARIA_DONE_PROJECTS','LARIA_TOTAL_ALBUMS',
    'LARIA_TOTAL_IMAGES','LARIA_TOTAL_VIDEOS','LARIA_TOTAL_DOCUMENTS','LARIA_SCAN_WARNINGS'
  ].forEach(k => PROP.deleteProperty(k));
  Logger.log('Đã xóa tiến độ scan. Chạy startParentScan() để bắt đầu lại.');
}

function extractFolderId_(input) {
  const value = String(input || '').trim();
  const match = value.match(/\/folders\/([a-zA-Z0-9_-]+)/) || value.match(/^([a-zA-Z0-9_-]{10,})$/);
  if (!match) throw new Error('Không đọc được Folder ID. Hãy dán URL thư mục Drive hoặc Folder ID.');
  return match[1];
}

/** Previous one-project permission test remains available. */
function testDriveAccess() {
  const input = Browser.inputBox('Laria Drive Sync', 'Dán URL hoặc Folder ID của một thư mục bạn có quyền xem:', Browser.Buttons.OK_CANCEL);
  if (input === 'cancel') return;
  const id = extractFolderId_(input);
  const folder = DriveApp.getFolderById(id);
  Logger.log(JSON.stringify({ ok: true, folderName: folder.getName(), folderId: folder.getId() }, null, 2));
}
