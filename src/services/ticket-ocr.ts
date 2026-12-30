/**
 * 票面 → 票号 OCR（拍照上传后端识别，客户端不做识别）。
 *
 * 取图: expo-image-picker（Web 走 `<input capture>`，原生走系统相机/相册）。
 * 识别: `fetchTicketOcrApi` 上传照片到网关 `POST /api/v1/ocr/ticket`，
 * 后端返回识别票号，客户端回填 Ticket Number 输入框（可编辑确认）。
 */
import { launchCameraAsync, type ImagePickerResult } from 'expo-image-picker';

import { fetchTicketOcrApi } from '@/src/api/results';
import { Toast } from '@/src/lib/toast';
import { isWeb } from '@/src/utils/format';

/** 取图结果：uri + 可选 base64（Web 端 FormData 需要 Blob，native 用 uri）。 */
interface PickedTicketImage {
  uri: string;
  base64?: string | null;
  type: string;
  name: string;
}

/**
 * 拍照或从相册取一张票面图。Web 端要求调用处于用户交互（按钮点击）调用栈内，
 * 否则浏览器拒绝调起相机；用户取消或取图失败返回 null。
 */
export async function pickTicketImage(): Promise<PickedTicketImage | null> {
  const result: ImagePickerResult = await launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.7, // 识别够用即可，压低上传体积
    exif: false,
    base64: true, // Web 端 FormData 需要 base64 构造 Blob
  });
  if (result.canceled || result.assets.length === 0) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  const uri = asset.uri;
  if (!uri) return null;
  return {
    uri,
    base64: asset.base64 ?? undefined,
    type: asset.mimeType ?? 'image/jpeg',
    name: asset.fileName ?? 'ticket.jpg',
  };
}

/** 把取图结果转成 FormData 可 append 的值（Web: Blob；原生: `{ uri, name, type }`）。 */
function toFormDataFile(file: PickedTicketImage): unknown {
  if (isWeb() && file.base64) {
    const binary = atob(file.base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: file.type });
  }
  return { uri: file.uri, name: file.name, type: file.type };
}

/**
 * 完整链路：取图 → 上传后端识别 → 返回识别结果。
 * 取消取图返回 null（页面无需提示）；识别失败/无结果 Toast 兜底。
 * @returns 识别出的最佳票号与候选列表；`picked=false` 表示用户取消取图。
 */
export async function scanTicketNumber(): Promise<{ picked: boolean; ticket: string | null; candidates: string[] }> {
  const file = await pickTicketImage();
  if (!file) return { picked: false, ticket: null, candidates: [] };
  Toast.loading('Reading ticket…');
  try {
    const formData = new FormData();
    formData.append('file', toFormDataFile(file) as never, file.name);
    const result = await fetchTicketOcrApi(formData);
    Toast.hide();
    if (!result.ticket) {
      Toast.show('Could not read the ticket number. Please retake or type it manually.');
    }
    return { picked: true, ticket: result.ticket, candidates: result.candidates };
  } catch {
    Toast.hide();
    Toast.show('Ticket scan failed. Please try again or type it manually.');
    return { picked: true, ticket: null, candidates: [] };
  }
}
