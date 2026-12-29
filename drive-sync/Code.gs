/**
 * Laria Drive Sync — phase 1: read-only folder scanner.
 * Run scanProjectFolder() from the Apps Script editor for the first test.
 * It does not move, rename, delete, or publish any Drive files.
 */
const CONFIG = {
  // Paste the ID of ONE project folder here for the pilot scan.
  ROOT_FOLDER_ID: '',
  MAX_FILES: 5000,
  MAX_DEPTH: 8
};

function scanProjectFolder() {
  if (!CONFIG.ROOT_FOLDER_ID) throw new Error('Set CONFIG.ROOT_FOLDER_ID first.');
  const root = DriveApp.getFolderById(CONFIG.ROOT_FOLDER_ID);
  const result = {
    projectFolderId: root.getId(),
    projectFolderName: root.getName(),
    scannedAt: new Date().toISOString(),
    albums: [],
    documents: [],
    warnings: []
  };
  const state = { count: 0 };
  scanFolder_(root, '', 0, result, state);
  Logger.log(JSON.stringify(result, null, 2));
  Logger.log('SUMMARY: ' + JSON.stringify({
    project: result.projectFolderName,
    albums: result.albums.length,
    images: result.albums.reduce((n, a) => n + a.images.length, 0),
    documents: result.documents.length,
    warnings: result.warnings
  }));
  return result;
}

function scanFolder_(folder, path, depth, result, state) {
  if (depth > CONFIG.MAX_DEPTH) {
    result.warnings.push('Vượt độ sâu cho phép: ' + path);
    return;
  }
  const folderPath = path ? path + '/' + folder.getName() : '';
  const images = [];
  const files = folder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    state.count++;
    if (state.count > CONFIG.MAX_FILES) {
      result.warnings.push('Đã dừng ở giới hạn ' + CONFIG.MAX_FILES + ' file.');
      return;
    }
    const mime = file.getMimeType();
    const item = {
      id: file.getId(),
      name: file.getName(),
      mimeType: mime,
      size: file.getSize(),
      modifiedAt: file.getLastUpdated().toISOString()
    };
    if (mime.indexOf('image/') === 0) {
      images.push(item);
    } else {
      result.documents.push(Object.assign({ folderPath: folderPath }, item));
    }
  }

  // Root folder itself is the project; each nested folder is an album.
  if (depth > 0) {
    result.albums.push({
      driveFolderId: folder.getId(),
      albumName: folder.getName(),
      folderPath: folderPath,
      imageCount: images.length,
      images: images
    });
  } else if (images.length) {
    result.albums.push({
      driveFolderId: folder.getId(),
      albumName: 'Ảnh trong thư mục chính',
      folderPath: '',
      imageCount: images.length,
      images: images
    });
  }

  const children = folder.getFolders();
  while (children.hasNext()) {
    scanFolder_(children.next(), folderPath, depth + 1, result, state);
    if (state.count > CONFIG.MAX_FILES) return;
  }
}

/** Quick permission check before scanning. */
function testDriveAccess() {
  if (!CONFIG.ROOT_FOLDER_ID) throw new Error('Set CONFIG.ROOT_FOLDER_ID first.');
  const folder = DriveApp.getFolderById(CONFIG.ROOT_FOLDER_ID);
  const result = {
    ok: true,
    folderName: folder.getName(),
    folderId: folder.getId(),
    message: 'Apps Script có thể đọc thư mục này.'
  };
  Logger.log(JSON.stringify(result, null, 2));
  return result;
}
