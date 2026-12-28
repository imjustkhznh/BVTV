/**
 * Màn hình 4: Giới thiệu doanh nghiệp, Nhãn hàng đối tác & Liên hệ đại lý
 */
window.MK = window.MK || {};

window.MK.AboutContactView = {
  render() {
    const { COMPANY } = window.MK;
    const { escapeHtml } = window.MK.utils;

    const statsGrid = COMPANY.stats
      .map(
        (stat) => `
          <div class="bg-white rounded-2xl border border-[#DCE4E0] p-5 space-y-1">
            <div class="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E] font-mono-tech">${escapeHtml(stat.value)}</div>
            <div class="text-xs sm:text-sm font-medium text-[#475A52]">${escapeHtml(stat.label)}</div>
          </div>
        `
      )
      .join('');

    const partnerCards = COMPANY.partners
      .map(
        (p) => `
          <div class="bg-white rounded-2xl border border-[#DCE4E0] p-4 sm:p-5 flex items-start gap-3.5">
            <div class="size-12 rounded-xl flex items-center justify-center text-white font-extrabold text-xs tracking-wider shrink-0" style="background-color: ${escapeHtml(p.accent)}">
              ${escapeHtml(p.code)}
            </div>
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-base font-bold text-[#0F3D2E]">${escapeHtml(p.name)}</h3>
                <span class="px-2 py-0.5 rounded-md bg-[#F6F8F7] border border-[#DCE4E0] text-[11px] font-semibold text-[#475A52]">${escapeHtml(p.origin)}</span>
              </div>
              <p class="text-xs sm:text-sm text-[#475A52] leading-relaxed">${escapeHtml(p.scope)}</p>
            </div>
          </div>
        `
      )
      .join('');

    const warehouseCards = COMPANY.warehouses
      .map(
        (wh) => `
          <div class="bg-white rounded-2xl border border-[#DCE4E0] p-5 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E8F7E]">
                <i data-lucide="warehouse" class="size-4" aria-hidden="true"></i>
                <span>${escapeHtml(wh.city)}</span>
              </span>
              <a href="tel:${escapeHtml(wh.phone.replace(/\D/g, ''))}" class="text-xs font-bold text-[#0F3D2E] hover:underline tabular-nums">${escapeHtml(wh.phone)}</a>
            </div>
            <h3 class="text-base font-bold text-[#0F3D2E]">${escapeHtml(wh.region)}</h3>
            <p class="text-sm text-[#475A52]">${escapeHtml(wh.address)}</p>
            <div class="pt-2 border-t border-[#DCE4E0]/70 text-xs text-[#475A52]">
              <strong class="text-[#0F3D2E]">Phạm vi giao nhận:</strong> ${escapeHtml(wh.coverage)}
            </div>
          </div>
        `
      )
      .join('');

    return `
      <!-- Breadcrumb & Giới thiệu doanh nghiệp -->
      <section class="bg-[#F6F8F7] border-b border-[#DCE4E0] py-10 lg:py-14">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <nav aria-label="Đường dẫn trang" class="text-xs font-medium text-[#475A52] flex items-center gap-2">
            <a href="#home" class="hover:text-[#0A6E61] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] rounded">Trang chủ</a>
            <i data-lucide="chevron-right" class="size-3.5" aria-hidden="true"></i>
            <span class="text-[#0F3D2E] font-semibold">Giới thiệu & Liên hệ đại lý</span>
          </nav>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-7 space-y-4">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#DCE4E0] text-xs font-bold text-[#0F3D2E]">
                <i data-lucide="building-2" class="size-3.5 text-[#0E8F7E]" aria-hidden="true"></i>
                <span>${escapeHtml(COMPANY.abbrev)} · MST: <span class="tabular-nums">${escapeHtml(COMPANY.taxCode)}</span></span>
              </div>
              <h1 class="font-display-serif text-3xl sm:text-4xl font-bold text-[#0F3D2E] tracking-tight leading-tight">
                ${escapeHtml(COMPANY.fullName)}
              </h1>
              <p class="text-base text-[#475A52] leading-relaxed max-w-2xl">
                Được thành lập từ năm ${COMPANY.establishedYear}, Minh Khai chuyên kinh doanh, phân phối thuốc bảo vệ thực vật, hóa chất nông nghiệp và phân bón lá chính hãng. Chúng tôi đồng hành cùng hệ thống đại lý vật tư nông nghiệp và bà con nông dân từ khâu chọn hoạt chất đến hướng dẫn kỹ thuật trên đồng ruộng.
              </p>
              <div class="text-sm text-[#475A52] space-y-1">
                <p><strong class="text-[#0F3D2E]">Tên quốc tế:</strong> ${escapeHtml(COMPANY.intlName)}</p>
                <p><strong class="text-[#0F3D2E]">Trụ sở chính:</strong> ${escapeHtml(COMPANY.headquarters.address)}</p>
              </div>
            </div>

            <div class="lg:col-span-5 grid grid-cols-2 gap-3.5">
              ${statsGrid}
            </div>
          </div>
        </div>
      </section>

      <!-- Kênh liên hệ trực tiếp: Điện thoại, Zalo & Form Đại lý (#FFFFFF) -->
      <section class="bg-white border-b border-[#DCE4E0] py-12 lg:py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <!-- Cột trái: Hotline, Zalo & Văn phòng -->
          <div class="lg:col-span-5 space-y-5">
            <div class="space-y-1.5">
              <h2 class="font-display-serif text-2xl font-bold text-[#0F3D2E]">Kết nối trực tiếp bộ phận Đại lý</h2>
              <p class="text-sm text-[#475A52]">Phản hồi báo giá sỉ và tư vấn kỹ thuật trong giờ hành chính (${escapeHtml(COMPANY.workingHours)}).</p>
            </div>

            <!-- Card Hotline -->
            <div class="bg-[#F6F8F7] rounded-2xl border border-[#DCE4E0] p-5 space-y-4">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <div class="text-xs font-semibold text-[#475A52]">Hotline Kinh doanh & Đại lý</div>
                  <a href="tel:${escapeHtml(COMPANY.hotlineRaw)}" class="text-2xl font-extrabold text-[#0F3D2E] hover:text-[#0A6E61] transition-colors tabular-nums block mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] rounded">
                    ${escapeHtml(COMPANY.hotline)}
                  </a>
                  <div class="text-xs text-[#475A52] mt-1 tabular-nums">ĐT cố định văn phòng: <strong>${escapeHtml(COMPANY.landline)}</strong></div>
                </div>
                <button
                  type="button"
                  data-copy-text="${escapeHtml(COMPANY.hotlineRaw)}"
                  aria-label="Sao chép số Hotline"
                  class="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#DCE4E0] hover:border-[#0E8F7E] text-xs font-semibold text-[#0F3D2E] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E]"
                >
                  <i data-lucide="copy" class="size-3.5 text-[#0E8F7E]" aria-hidden="true"></i>
                  <span>Sao chép</span>
                </button>
              </div>

              <div class="pt-4 border-t border-[#DCE4E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div class="text-xs font-semibold text-[#475A52]">Zalo OA / Hỗ trợ kỹ thuật</div>
                  <div class="text-base font-bold text-[#0A6E61] tabular-nums mt-0.5">${escapeHtml(COMPANY.zaloPhone)}</div>
                </div>
                <a
                  href="${escapeHtml(COMPANY.zaloUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D2E] hover:bg-[#0A6E61] text-white text-sm font-bold transition-[background-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2"
                >
                  <i data-lucide="message-circle" class="size-4" aria-hidden="true"></i>
                  <span>Mở Zalo ngay</span>
                </a>
              </div>
            </div>

            <!-- Card Email & Địa chỉ -->
            <div class="bg-white rounded-2xl border border-[#DCE4E0] p-5 space-y-3 text-sm">
              <div class="flex items-start gap-3">
                <i data-lucide="mail" class="size-4 text-[#0E8F7E] shrink-0 mt-1" aria-hidden="true"></i>
                <div>
                  <div class="text-xs text-[#475A52]">Email báo giá & Hợp tác</div>
                  <a href="mailto:${escapeHtml(COMPANY.email)}" class="font-semibold text-[#0F3D2E] hover:underline">${escapeHtml(COMPANY.email)}</a>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <i data-lucide="map-pin" class="size-4 text-[#0E8F7E] shrink-0 mt-1" aria-hidden="true"></i>
                <div>
                  <div class="text-xs text-[#475A52]">${escapeHtml(COMPANY.headquarters.label)}</div>
                  <div class="font-medium text-[#10241C] leading-relaxed">${escapeHtml(COMPANY.headquarters.address)}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Cột phải: Form Đăng ký làm đại lý / Báo giá sỉ -->
          <div class="lg:col-span-7">
            <div class="bg-[#F6F8F7] rounded-3xl border border-[#DCE4E0] p-6 sm:p-8 space-y-5">
              <div class="space-y-1">
                <h2 class="font-display-serif text-2xl font-bold text-[#0F3D2E]">Đăng ký đại lý & Yêu cầu bảng giá sỉ</h2>
                <p class="text-sm text-[#475A52]">Để lại thông tin cửa hàng hoặc hợp tác xã, đội ngũ phụ trách vùng sẽ liên hệ qua điện thoại/Zalo.</p>
              </div>

              <div id="mk-dealer-form-success" class="hidden rounded-2xl bg-white border border-[#0E8F7E] p-4 text-sm text-[#0F3D2E] flex items-start gap-3" role="status">
                <i data-lucide="check-circle-2" class="size-5 text-[#0E8F7E] shrink-0 mt-0.5" aria-hidden="true"></i>
                <div>
                  <strong class="block">Đã ghi nhận yêu cầu hợp tác đại lý!</strong>
                  <span class="text-[#475A52]">Bộ phận kinh doanh Minh Khai sẽ liên hệ lại qua số điện thoại/Zalo bạn đã cung cấp trong vòng 2 giờ làm việc.</span>
                </div>
              </div>

              <form id="mk-dealer-form" novalidate class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label for="dealer-name" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                      Họ và tên người liên hệ <span class="text-red-700" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="dealer-name"
                      name="name"
                      type="text"
                      required
                      autocomplete="name"
                      placeholder="Nguyễn Văn An"
                      class="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE4E0] bg-white text-sm text-[#10241C] focus:outline-none focus:ring-2 focus:ring-[#0E8F7E]"
                    />
                    <p id="error-dealer-name" class="hidden mt-1 text-xs font-medium text-red-700" role="alert"></p>
                  </div>

                  <div>
                    <label for="dealer-phone" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                      Số điện thoại / Zalo <span class="text-red-700" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="dealer-phone"
                      name="phone"
                      type="tel"
                      required
                      autocomplete="tel"
                      inputmode="tel"
                      spellcheck="false"
                      placeholder="0912 345 678"
                      class="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE4E0] bg-white text-sm text-[#10241C] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0E8F7E]"
                    />
                    <p id="error-dealer-phone" class="hidden mt-1 text-xs font-medium text-red-700" role="alert"></p>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label for="dealer-store" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                      Tên cửa hàng VTNN / Hợp tác xã
                    </label>
                    <input
                      id="dealer-store"
                      name="store"
                      type="text"
                      autocomplete="organization"
                      placeholder="Đại lý VTNN Phú Cường"
                      class="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE4E0] bg-white text-sm text-[#10241C] focus:outline-none focus:ring-2 focus:ring-[#0E8F7E]"
                    />
                  </div>

                  <div>
                    <label for="dealer-region" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                      Khu vực / Tỉnh thành <span class="text-red-700" aria-hidden="true">*</span>
                    </label>
                    <select
                      id="dealer-region"
                      name="region"
                      required
                      class="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE4E0] bg-white text-sm text-[#10241C] focus:outline-none focus:ring-2 focus:ring-[#0E8F7E] cursor-pointer"
                    >
                      <option value="">Chọn khu vực phân phối</option>
                      <option value="Mien Bac">Đồng bằng sông Hồng & Miền Bắc</option>
                      <option value="Mien Trung">Bắc Trung Bộ & Duyên hải Miền Trung</option>
                      <option value="Tay Nguyen">Tây Nguyên (Đắk Lắk, Gia Lai, Lâm Đồng)</option>
                      <option value="Dong Nam Bo">Đông Nam Bộ</option>
                      <option value="DBSCL">Đồng bằng sông Cửu Long</option>
                    </select>
                    <p id="error-dealer-region" class="hidden mt-1 text-xs font-medium text-red-700" role="alert"></p>
                  </div>
                </div>

                <div>
                  <label for="dealer-note" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                    Nhóm sản phẩm quan tâm hoặc sản lượng dự kiến
                  </label>
                  <textarea
                    id="dealer-note"
                    name="note"
                    rows="3"
                    placeholder="Ví dụ: Cần bảng giá sỉ thuốc trừ rầy lúa (MinhKhai-Imida 700WG), thuốc lem lép hạt MK-Azoxy Top…"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4E0] bg-white text-sm text-[#10241C] focus:outline-none focus:ring-2 focus:ring-[#0E8F7E]"
                  ></textarea>
                </div>

                <div class="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="submit"
                    class="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-xl bg-[#E3A92F] hover:bg-[#CF9620] text-[#0F3D2E] text-sm font-bold cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D2E]"
                  >
                    <i data-lucide="send" class="size-4" aria-hidden="true"></i>
                    <span>Gửi yêu cầu đăng ký đại lý</span>
                  </button>
                  <span class="text-xs text-[#475A52]">Bảo mật thông tin đại lý đối tác.</span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      <!-- Nhãn hàng & Đối tác chiến lược (#F6F8F7) -->
      <section class="bg-[#F6F8F7] border-b border-[#DCE4E0] py-12 lg:py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div class="max-w-2xl space-y-1.5">
            <h2 class="font-display-serif text-2xl sm:text-3xl font-bold text-[#0F3D2E]">Nhãn hàng & Đối tác cung ứng chiến lược</h2>
            <p class="text-sm sm:text-base text-[#475A52]">
              Hợp tác nguồn hoạt chất và công nghệ phối chế từ các tập đoàn nông dược hàng đầu thế giới và Việt Nam.
            </p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            ${partnerCards}
          </div>
        </div>
      </section>

      <!-- Hệ thống kho vận vùng miền (#FFFFFF) -->
      <section class="bg-white py-12 lg:py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div class="max-w-2xl space-y-1.5">
            <h2 class="font-display-serif text-2xl sm:text-3xl font-bold text-[#0F3D2E]">Hệ thống kho vận & Điểm giao nhận đại lý</h2>
            <p class="text-sm sm:text-base text-[#475A52]">Đảm bảo cung ứng kịp thời vụ cho các đại lý tại Miền Bắc, Tây Nguyên và Đồng bằng sông Cửu Long.</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            ${warehouseCards}
          </div>
        </div>
      </section>
    `;
  },

  bindEvents() {
    const { showToast } = window.MK.utils;

    // Nút sao chép hotline
    document.querySelectorAll('[data-copy-text]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.getAttribute('data-copy-text') || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(text)
            .then(() => showToast(`Đã sao chép số ${text}`))
            .catch(() => showToast(`Số Hotline: ${text}`));
        } else {
          showToast(`Số Hotline: ${text}`);
        }
      });
    });

    // Validate form đăng ký đại lý
    const form = document.getElementById('mk-dealer-form');
    const successBox = document.getElementById('mk-dealer-form-success');
    if (!form) return;

    const setFieldError = (fieldId, errorId, message) => {
      const input = document.getElementById(fieldId);
      const err = document.getElementById(errorId);
      if (!input || !err) return;

      if (message) {
        err.textContent = message;
        err.classList.remove('hidden');
        input.setAttribute('aria-invalid', 'true');
        input.classList.add('border-red-600');
      } else {
        err.textContent = '';
        err.classList.add('hidden');
        input.removeAttribute('aria-invalid');
        input.classList.remove('border-red-600');
      }
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('dealer-name');
      const phoneEl = document.getElementById('dealer-phone');
      const regionEl = document.getElementById('dealer-region');

      let firstInvalid = null;

      if (!nameEl.value.trim()) {
        setFieldError('dealer-name', 'error-dealer-name', 'Vui lòng nhập họ tên người liên hệ.');
        firstInvalid = firstInvalid || nameEl;
      } else {
        setFieldError('dealer-name', 'error-dealer-name', '');
      }

      const cleanPhone = phoneEl.value.replace(/\s+/g, '');
      if (!/^(0|\+84)[0-9]{8,10}$/.test(cleanPhone)) {
        setFieldError('dealer-phone', 'error-dealer-phone', 'Vui lòng nhập số điện thoại Việt Nam hợp lệ (ví dụ: 0988376325).');
        firstInvalid = firstInvalid || phoneEl;
      } else {
        setFieldError('dealer-phone', 'error-dealer-phone', '');
      }

      if (!regionEl.value) {
        setFieldError('dealer-region', 'error-dealer-region', 'Vui lòng chọn khu vực phân phối.');
        firstInvalid = firstInvalid || regionEl;
      } else {
        setFieldError('dealer-region', 'error-dealer-region', '');
      }

      if (firstInvalid) {
        firstInvalid.focus();
        showToast('Vui lòng kiểm tra lại các trường thông tin bắt buộc.', 'error');
        return;
      }

      if (successBox) {
        successBox.classList.remove('hidden');
      }
      form.reset();
      showToast('Đã gửi yêu cầu đăng ký đại lý thành công!');
    });
  },
};
