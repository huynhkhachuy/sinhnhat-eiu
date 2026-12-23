import {
  MAX_SHARE_PHOTOS, createTreeShare, requestTreeShare, treeShareIdentity, treeShareUrl,
} from '../storage/TreeShare.js';
import { renderTreeSharePoster } from './TreeSharePoster.js';

const SHARER_NAME_KEY = 'galaxy_tree_sharer_name';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function createUploadNoticeCard() {
  const card = element('div', '', 'tree-share-uploading-card');
  const head = element('div', '', 'tree-share-uploading-head');
  const spinner = element('span', '', 'tree-share-spinner');
  spinner.setAttribute('aria-hidden', 'true');
  const progress = element('span', 'Đang chuẩn bị tải ảnh lên…', 'tree-share-uploading-progress');
  head.append(spinner, progress);

  const notice = element('section', '', 'tree-share-notice');
  notice.append(
    element('strong', 'Thông tin dự án mã nguồn mở và tuyên bố bản quyền', 'tree-share-notice-title'),
    element('p', 'Chào mừng mọi người trải nghiệm và sử dụng dự án mã nguồn mở này! Nếu yêu thích dự án, hãy nhấn Star ⭐ để ủng hộ nhé!'),
  );

  const tutorial = element('p');
  tutorial.append(
    'Để xem bản demo và hướng dẫn sử dụng chi tiết, hãy theo dõi tài khoản TikTok của tôi: ',
    element('strong', 'Vvxxx1223', 'tree-share-notice-accent'),
    '. Tại đây có hướng dẫn sử dụng chi tiết.',
  );

  const copyright = element('p');
  copyright.append(
    element('strong', 'Tuyên bố bản quyền: ', 'tree-share-notice-accent'),
    'Toàn bộ mã nguồn, thiết kế giao diện và trải nghiệm tương tác của dự án này đều do cá nhân tôi tự nghiên cứu và xây dựng. Nếu muốn phát triển dựa trên dự án này, đăng tải lại, giới thiệu trong video hoặc sử dụng cho các mục đích khác, vui lòng ghi rõ nguồn gốc và thông tin tác giả (kho GitHub của dự án và tài khoản TikTok Vvxxx1223). Nghiêm cấm tự ý xóa thông tin tác giả, mua bán lại hoặc sử dụng thương mại trái phép khi chưa được cho phép. Mọi hành vi vi phạm bản quyền sẽ bị xử lý theo quy định.',
  );

  notice.append(tutorial, copyright);
  card.append(head, notice);
  return { card, progress };
}

function button(text, onClick, className = 'tool-btn') {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

function loadSharerName() {
  try {
    return localStorage.getItem(SHARER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

function saveSharerName(name) {
  try {
    if (name) localStorage.setItem(SHARER_NAME_KEY, name);
    else localStorage.removeItem(SHARER_NAME_KEY);
  } catch {
    // Bỏ qua lỗi bộ nhớ cục bộ
  }
}

export function isMobileDevice(win = globalThis.window, nav = globalThis.navigator) {
  const ua = nav?.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile|MicroMessenger/i.test(ua)) return true;
  return Boolean(win?.matchMedia?.('(pointer: coarse)')?.matches);
}

function canvasToBlob(canvas, type, quality) {
  if (!canvas?.toBlob) return Promise.resolve(null);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob || null), type, quality);
  });
}

export function canShareImageFile(file, nav = globalThis.navigator) {
  if (!file || typeof nav?.share !== 'function') return false;
  if (typeof nav.canShare !== 'function') return true;
  try {
    return Boolean(nav.canShare({ files: [file] }));
  } catch {
    return false;
  }
}

export function savePosterImage({
  blob,
  file,
  filename,
  mobile = isMobileDevice(),
  nav = globalThis.navigator,
  doc = globalThis.document,
  urlApi = globalThis.URL,
}) {
  if (mobile) {
    if (canShareImageFile(file, nav)) {
      const sharePromise = nav.share({ files: [file] });
      return Promise.resolve(sharePromise).then(
        () => ({ outcome: 'shared', message: 'Đã mở cửa sổ lưu của hệ thống. Vui lòng kiểm tra ảnh áp phích trong thư viện ảnh.' }),
        (err) =>
          err?.name === 'AbortError'
            ? { outcome: 'cancelled', message: 'Bạn đã hủy thao tác lưu. Bạn cũng có thể nhấn giữ ảnh áp phích phía trên và chọn "Lưu vào Ảnh".' }
            : { outcome: 'long-press', message: 'Trình duyệt hiện tại không hỗ trợ lưu ảnh trực tiếp vào thư viện. Vui lòng nhấn giữ ảnh áp phích phía trên và chọn "Lưu vào Ảnh / Lưu hình ảnh".' }
      );
    }
    return Promise.resolve({
      outcome: 'long-press',
      message: 'Vui lòng nhấn giữ ảnh áp phích phía trên và chọn "Lưu vào thư viện ảnh / Lưu vào Ảnh".',
    });
  }

  if (!blob) {
    return Promise.resolve({ outcome: 'error', message: 'Xuất ảnh áp phích thất bại. Vui lòng nhấp chuột phải vào ảnh để lưu.' });
  }
  const href = urlApi.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = href;
  a.download = filename;
  doc.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => urlApi.revokeObjectURL(href), 15000);
  return Promise.resolve({ outcome: 'downloaded', message: 'Đã bắt đầu tải ảnh áp phích xuống.' });
}

export class TreeShareDialog {
  constructor(getTree) {
    this.getTree = getTree;
    this.dialog = document.getElementById('tree-share-dialog');
    this.title = document.getElementById('tree-share-title');
    this.content = document.getElementById('tree-share-content');
    this.status = document.getElementById('tree-share-status');
    this.closeButton = document.getElementById('tree-share-close');
    this.dialog.addEventListener('cancel', (event) => {
      if (this.closeButton.disabled) event.preventDefault();
    });
    document.getElementById('btn-tree-share').addEventListener('click', () => this.selectPhotos());
    document.getElementById('btn-tree-share-manage').addEventListener('click', () => {
      this.open('Quản lý chia sẻ');
      this.manage();
    });
  }

  open(title) {
    this.title.textContent = title;
    this.content.replaceChildren();
    this.status.textContent = '';
    if (!this.dialog.open) this.dialog.showModal();
  }

  selectPhotos() {
    this.open('Chia sẻ cây Giáng Sinh');
    const tree = this.getTree();
    const note = element('p', 'Chủ đề hiện tại, lời chúc và những bức ảnh được chọn (không bắt buộc) sẽ được kết hợp để tạo thành áp phích chia sẻ. Bất kỳ ai có liên kết hoặc mã QR đều có thể xem nội dung.', 'photo-modal-tip');
    const sharerField = element('label', '', 'blessing-field');
    sharerField.append(element('span', 'Tên người chia sẻ (không bắt buộc, sẽ được in trên áp phích)'));
    const sharerInput = element('input', '', 'blessing-input');
    sharerInput.type = 'text';
    sharerInput.maxLength = 24;
    sharerInput.placeholder = 'Ví dụ: Tên của bạn / Ngôi sao nhỏ';
    sharerInput.value = loadSharerName();
    sharerField.append(sharerInput);

    const grid = element('div', '', 'photo-grid tree-share-selection');
    const choices = tree.photos.map((src, index) => {
      const card = element('label', '', 'photo-thumb-card');
      const checkbox = element('input');
      checkbox.type = 'checkbox';
      checkbox.setAttribute('aria-label', 'Chọn ảnh thứ ' + (index + 1));
      checkbox.checked = index < MAX_SHARE_PHOTOS;
      const img = element('img');
      img.src = src;
      img.alt = '';
      img.loading = 'lazy';
      card.append(img, checkbox);
      grid.append(card);
      return checkbox;
    });
    const form = element('div', '', 'tree-share-form');
    const actions = element('div', '', 'photo-modal-actions');
    const submit = button('Tải ảnh lên và tạo áp phích chia sẻ', async () => {
      const photos = tree.photos.filter((_, index) => choices[index].checked);
      const sharerName = sharerInput.value.trim();
      saveSharerName(sharerName);
      submit.disabled = this.closeButton.disabled = sharerInput.disabled = true;
      choices.forEach((choice) => { choice.disabled = true; });
      const { card, progress } = createUploadNoticeCard();
      form.classList.add('hidden');
      this.content.append(card);
      this.status.textContent = '';
      try {
        const treeCanvas = tree.captureTree?.();
        const id = await createTreeShare({ ...tree, photos }, {
          onProgress: (message) => { progress.textContent = message; },
        });
        await this.showLink(id, {
          greeting: tree.greeting,
          blessing: tree.blessing,
          sharerName,
          themeId: tree.themeId,
          photoCount: photos.length,
          treeCanvas,
        });
      } catch (error) {
        card.remove();
        form.classList.remove('hidden');
        this.status.textContent = error.message;
      } finally {
        this.closeButton.disabled = sharerInput.disabled = false;
        choices.forEach((choice) => { choice.disabled = false; });
        submit.disabled = false;
      }
    }, 'tool-btn active');
    const update = () => {
      const count = choices.filter((choice) => choice.checked).length;
      if (!tree.photos.length) {
        this.status.textContent = 'Chưa có ảnh nào được tải lên · Bạn vẫn có thể chia sẻ cây Giáng Sinh và lời chúc mùa đông';
      } else if (!count) {
        this.status.textContent = 'Đã chọn 0 ảnh · Chỉ chia sẻ cây Giáng Sinh và lời chúc mùa đông';
      } else {
        this.status.textContent = 'Đã chọn ' + count + ' ảnh · Tối đa ' + MAX_SHARE_PHOTOS + ' ảnh cho mỗi lần chia sẻ';
      }
      submit.textContent = count > 0 ? 'Tải ảnh lên và tạo áp phích chia sẻ' : 'Tạo áp phích chia sẻ';
      submit.disabled = count > MAX_SHARE_PHOTOS;
    };
    grid.addEventListener('change', update);
    actions.append(submit);
    if (tree.photos.length) {
      form.append(note, sharerField, grid, actions);
    } else {
      form.append(note, sharerField, actions);
    }
    this.content.append(form);
    update();
  }

  async showLink(shareId, meta = {}) {
    this.open('Áp phích chia sẻ cây Giáng Sinh');
    const url = treeShareUrl(shareId);
    const note = element('p', 'Sau khi lưu áp phích, hãy gửi cho bạn bè qua Zalo. Bạn bè chỉ cần quét mã QR là có thể thưởng thức cây Giáng Sinh và những bức ảnh.', 'photo-modal-tip');
    const field = element('input', '', 'blessing-input tree-share-link');
    field.readOnly = true;
    field.value = url;
    field.setAttribute('aria-label', 'Liên kết chia sẻ');
    field.addEventListener('focus', () => field.select());
    const actions = element('div', '', 'photo-modal-actions');
    const open = element('a', 'Mở nội dung chia sẻ', 'tool-btn');
    open.href = url;
    open.target = '_blank';
    open.rel = 'noopener';
    actions.append(button('Sao chép liên kết', async () => {
      try {
        await navigator.clipboard.writeText(url);
        this.status.textContent = 'Đã sao chép liên kết';
      } catch {
        field.focus();
        this.status.textContent = 'Vui lòng sao chép liên kết đã được chọn theo cách thủ công';
      }
    }), open);
    this.content.append(note, field, actions);
    this.status.textContent = 'Đang tạo áp phích chia sẻ…';
    try {
      const tree = this.getTree();
      const canvas = await renderTreeSharePoster({
        treeCanvas: meta.treeCanvas ?? tree.captureTree?.(),
        greeting: meta.greeting ?? tree.greeting,
        blessing: meta.blessing ?? tree.blessing,
        sharerName: meta.sharerName ?? loadSharerName(),
        themeId: meta.themeId ?? tree.themeId,
        photoCount: meta.photoCount ?? tree.photos.length,
        shareUrl: url,
      });
      const mobile = isMobileDevice();
      const mimeType = mobile ? 'image/jpeg' : 'image/png';
      const quality = mobile ? 0.95 : undefined;
      const filename = mobile ? 'Ap-phich-chia-se-cay-Giang-Sinh.jpg' : 'Ap-phich-chia-se-cay-Giang-Sinh.png';

      const image = element('img', '', 'tree-share-poster');
      image.src = canvas.toDataURL(mimeType, quality);
      image.alt = 'Áp phích chia sẻ cây Giáng Sinh';

      const posterBlob = await canvasToBlob(canvas, mimeType, quality);
      const posterFile =
        posterBlob && typeof File !== 'undefined'
          ? new File([posterBlob], filename, { type: mimeType })
          : null;
      const mobileCanShare = mobile && canShareImageFile(posterFile);
      const saveLabel = !mobile ? 'Lưu áp phích' : mobileCanShare ? 'Lưu vào thư viện ảnh' : 'Nhấn giữ để lưu ảnh';

      const saveBtn = button(saveLabel, async () => {
        const result = await savePosterImage({
          blob: posterBlob,
          file: posterFile,
          filename,
          mobile,
        });
        this.status.textContent = result.message;
        if (result.outcome === 'long-press') {
          image.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        }
      }, 'tool-btn active');

      note.after(image);
      actions.prepend(saveBtn);
      if (mobile) {
        note.textContent = mobileCanShare
          ? 'Nhấn "Lưu vào thư viện ảnh", sau đó chọn "Lưu hình ảnh" trong cửa sổ hệ thống hoặc nhấn giữ áp phích để lưu ảnh.'
          : 'Vui lòng nhấn giữ ảnh áp phích phía trên và chọn "Lưu vào thư viện ảnh / Lưu vào Ảnh".';
        this.status.textContent = mobileCanShare
          ? 'Ảnh áp phích đã được tạo. Nhấn "Lưu vào thư viện ảnh" hoặc nhấn giữ ảnh để lưu vào thư viện.'
          : 'Ảnh áp phích đã được tạo. Vui lòng nhấn giữ ảnh phía trên để lưu vào thư viện ảnh.';
      } else {
        this.status.textContent = 'Áp phích chia sẻ đã được tạo. Hãy lưu ảnh và gửi cho bạn bè để họ quét mã QR.';
      }
    } catch {
      this.status.textContent = 'Không thể tạo áp phích. Bạn vẫn có thể sao chép liên kết bên dưới để chia sẻ.';
    }
  }

  async manage() {
    const identity = treeShareIdentity();
    if (!identity) {
      this.status.textContent = 'Trình duyệt này chưa có nội dung chia sẻ nào để quản lý.';
      return;
    }
    this.status.textContent = 'Đang tải lịch sử chia sẻ…';
    this.closeButton.disabled = true;
    try {
      const result = await requestTreeShare({ action: 'list', ...identity });
      const list = element('div', '', 'tree-share-history');
      const actions = element('div', '', 'photo-modal-actions');
      const update = async (action, shareId) => {
        if (action === 'revoke' && !window.confirm('Bạn có chắc muốn thu hồi nội dung chia sẻ hoặc xóa bản nháp này không? Mã QR ban đầu sẽ không còn hiệu lực.')) return;
        [...list.querySelectorAll('button'), ...actions.querySelectorAll('button')]
          .forEach((node) => { node.disabled = true; });
        this.closeButton.disabled = true;
        try {
          await requestTreeShare({ action, ...identity, shareId });
          await this.manage();
        } catch (error) {
          this.status.textContent = error.message;
          [...list.querySelectorAll('button'), ...actions.querySelectorAll('button')]
            .forEach((node) => { node.disabled = false; });
        } finally {
          this.closeButton.disabled = false;
        }
      };
      for (const share of result.shares) {
        const row = element('section', '', 'tree-share-history-row');
        const rowActions = element('div', '', 'photo-modal-actions');
        const published = share.kind === 'published';
        row.append(element('strong', share.greeting), element('p',
          (published ? 'Đã xuất bản' : 'Bản nháp đang tải lên') + ' · ' + share.photoCount + ' ảnh · ' +
          new Date(share.updatedAt).toLocaleString(), 'photo-modal-tip'));
        if (published) {
          rowActions.append(button('Xem áp phích', () => this.showLink(share.shareId, {
            greeting: share.greeting,
            themeId: share.themeId,
            photoCount: share.photoCount,
          })));
        }
        rowActions.append(button(published ? 'Thu hồi chia sẻ' : 'Xóa bản nháp',
          () => update('revoke', share.shareId)));
        row.append(rowActions);
        list.append(row);
      }
      if (result.cleanupPending) {
        actions.append(button('Thử dọn dẹp lại', () => update('retry-cleanup')));
      }
      this.content.replaceChildren(list, actions);
      this.status.textContent = result.shares.length ? '' : 'Trình duyệt này không có nội dung chia sẻ nào để quản lý.';
    } catch (error) {
      this.status.textContent = error.message;
    } finally {
      this.closeButton.disabled = false;
    }
  }
}