const MB = 1024 * 1024
export const KINDS = { image: 'Ảnh', video: 'Video', audio: 'Âm thanh', document: 'Tài liệu' }
export type Kind = keyof typeof KINDS

export const TYPES: Record<string, { kind: Kind; ext: string; max: number }> = {
  'image/jpeg': { kind: 'image', ext: 'jpg', max: 5 },
  'image/png': { kind: 'image', ext: 'png', max: 5 },
  'image/webp': { kind: 'image', ext: 'webp', max: 5 },
  'image/gif': { kind: 'image', ext: 'gif', max: 5 },
  'video/mp4': { kind: 'video', ext: 'mp4', max: 50 },
  'audio/mpeg': { kind: 'audio', ext: 'mp3', max: 20 },
  'application/pdf': { kind: 'document', ext: 'pdf', max: 20 },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { kind: 'document', ext: 'docx', max: 20 },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { kind: 'document', ext: 'xlsx', max: 20 },
}

export function validateFile(file: { name: string; type: string; size: number }): string | null {
  const type = TYPES[file.type]
  if (!type) return `${file.name}: định dạng không được hỗ trợ.`
  if (file.size === 0) return `${file.name}: file rỗng.`
  if (file.size > type.max * MB) return `${file.name}: vượt quá ${type.max} MB.`
  return null
}
export const formatSize = (bytes: number) => bytes < MB ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / MB).toFixed(1)} MB`
