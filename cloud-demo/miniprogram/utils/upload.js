/**
 * 云存储上传工具类
 */

/**
 * 上传单个文件到云存储
 * @param {string} filePath - 本地文件路径
 * @param {string} cloudPath - 云存储路径
 * @returns {Promise<string>} 文件ID
 */
const uploadFile = async (filePath, cloudPath) => {
  if (!filePath) {
    throw new Error('文件路径不能为空')
  }

  // 如果已经是云文件，直接返回
  if (filePath.startsWith('cloud://')) {
    return filePath
  }

  try {
    const res = await wx.cloud.uploadFile({
      cloudPath,
      filePath
    })
    return res.fileID
  } catch (e) {
    console.error('上传文件失败:', e)
    throw e
  }
}

/**
 * 上传图片并压缩
 * @param {string} filePath - 本地图片路径
 * @param {string} type - 图片类型 (logo/avatar/images/staff/services)
 * @param {string} id - 关联ID (商家ID/用户ID等)
 * @returns {Promise<string>} 文件ID
 */
const uploadImage = async (filePath, type, id) => {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substr(2, 9)
  const ext = filePath.split('.').pop() || 'png'
  const cloudPath = `${type}/${id}/${timestamp}_${random}.${ext}`
  return await uploadFile(filePath, cloudPath)
}

/**
 * 批量上传图片
 * @param {string[]} filePaths - 本地图片路径数组
 * @param {string} type - 图片类型
 * @param {string} id - 关联ID
 * @param {Function} onProgress - 进度回调 (index, total)
 * @returns {Promise<string[]>} 文件ID数组
 */
const uploadImages = async (filePaths, type, id, onProgress) => {
  const results = []
  for (let i = 0; i < filePaths.length; i++) {
    const fileID = await uploadImage(filePaths[i], type, id)
    results.push(fileID)
    if (onProgress) {
      onProgress(i + 1, filePaths.length)
    }
  }
  return results
}

/**
 * 上传商家Logo
 * @param {string} filePath - 本地图片路径
 * @param {string} merchantId - 商家ID
 * @returns {Promise<string>} 文件ID
 */
const uploadMerchantLogo = async (filePath, merchantId) => {
  return await uploadImage(filePath, 'merchants', merchantId)
}

/**
 * 上传商家照片
 * @param {string|string[]} filePaths - 本地图片路径或路径数组
 * @param {string} merchantId - 商家ID
 * @param {Function} onProgress - 进度回调
 * @returns {Promise<string|string[]>} 文件ID或文件ID数组
 */
const uploadMerchantImages = async (filePaths, merchantId, onProgress) => {
  if (Array.isArray(filePaths)) {
    return await uploadImages(filePaths, 'merchants', merchantId, onProgress)
  }
  return await uploadImage(filePaths, 'merchants', merchantId)
}

/**
 * 上传服务人员照片
 * @param {string} filePath - 本地图片路径
 * @param {string} merchantId - 商家ID
 * @param {string} staffId - 人员ID
 * @returns {Promise<string>} 文件ID
 */
const uploadStaffImage = async (filePath, merchantId, staffId) => {
  return await uploadImage(filePath, `merchants/${merchantId}/staff`, staffId)
}

/**
 * 上传服务/菜品照片
 * @param {string} filePath - 本地图片路径
 * @param {string} merchantId - 商家ID
 * @param {string} serviceId - 服务ID
 * @returns {Promise<string>} 文件ID
 */
const uploadServiceImage = async (filePath, merchantId, serviceId) => {
  return await uploadImage(filePath, `merchants/${merchantId}/services`, serviceId)
}

/**
 * 上传用户头像
 * @param {string} filePath - 本地图片路径
 * @param {string} openid - 用户openid
 * @returns {Promise<string>} 文件ID
 */
const uploadUserAvatar = async (filePath, openid) => {
  return await uploadImage(filePath, 'users', openid)
}

/**
 * 删除云存储文件
 * @param {string|string[]} fileIDs - 文件ID或文件ID数组
 * @returns {Promise<void>}
 */
const deleteFiles = async (fileIDs) => {
  if (!fileIDs) return

  const ids = Array.isArray(fileIDs) ? fileIDs : [fileIDs]
  // 过滤掉非云文件
  const cloudFiles = ids.filter(id => id && id.startsWith('cloud://'))

  if (cloudFiles.length === 0) return

  try {
    await wx.cloud.deleteFile({
      fileList: cloudFiles
    })
  } catch (e) {
    console.error('删除文件失败:', e)
  }
}

/**
 * 获取临时文件链接
 * @param {string|string[]} fileIDs - 文件ID或文件ID数组
 * @returns {Promise<string|string[]>} 临时文件链接
 */
const getTempFileURL = async (fileIDs) => {
  const ids = Array.isArray(fileIDs) ? fileIDs : [fileIDs]

  try {
    const res = await wx.cloud.getTempFileURL({
      fileList: ids
    })
    const urls = res.fileList.map(f => f.tempFileURL)
    return Array.isArray(fileIDs) ? urls : urls[0]
  } catch (e) {
    console.error('获取临时链接失败:', e)
    throw e
  }
}

module.exports = {
  uploadFile,
  uploadImage,
  uploadImages,
  uploadMerchantLogo,
  uploadMerchantImages,
  uploadStaffImage,
  uploadServiceImage,
  uploadUserAvatar,
  deleteFiles,
  getTempFileURL
}
