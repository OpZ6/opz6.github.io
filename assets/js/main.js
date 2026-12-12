/*
	Multiverse by HTML5 UP
	html5up.net | @ajlkn
	Free for personal and commercial use under the CCA 3.0 license (html5up.net/license)

	---------------------------------------------------------------------------
	本站改造（无 jQuery 版本）
	---------------------------------------------------------------------------
	1. 彻底移除 jQuery 依赖：原主题依赖 jquery.min.js(30.5KB) +
	   jquery.poptrox.min.js(3.9KB) + util.js(3.5KB)，合计约 38KB 且是 3 个独立请求。
	   本文件用原生 API 重写全部逻辑，包括：
	     · 缩略图 IntersectionObserver 懒加载
	     · 灯箱（原 poptrox）：缩放动画、前后导航、键盘方向键、ESC 关闭、
	       点击遮罩关闭、标题说明、加载指示器
	     · 面板（MENU 抽屉）：展开/收起、ESC 关闭、点击外部关闭
	     · 字体断点（原 breakpoints.js 保留，因其本身已是原生实现）
	     · 首屏 is-preload 动画
	2. 保留原有 CSS 类名（.poptrox-popup / .closer / .nav-previous / .nav-next /
	   .caption / .loader），因此 main.css 里 30 处弹层样式无需改动。
	---------------------------------------------------------------------------
*/
(function () {
	'use strict';

	var body = document.body;
	var docEl = document.documentElement;

	// ======================================================================
	// 缩略图滚动加载：仅在元素接近视口时设置 background-image。
	// CSS background 不受 loading="lazy" 约束，不做这一步会把整页 161 张
	// 图全部下载完。
	// ======================================================================
	var lazyObserver = null;
	if ('IntersectionObserver' in window) {
		lazyObserver = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				var el = entry.target;
				lazyObserver.unobserve(el);
				var src = el.getAttribute('data-lazy-src');
				if (src) {
					el.style.backgroundImage = 'url("' + src + '")';
					el.removeAttribute('data-lazy-src');
				}
			});
		}, { rootMargin: '300px 0px', threshold: 0 });
	}

	function lazyBackground(el, src) {
		if (!el || !src) return;
		if (lazyObserver) {
			el.setAttribute('data-lazy-src', src);
			lazyObserver.observe(el);
		} else {
			el.style.backgroundImage = 'url("' + src + '")';
		}
	}

	// ======================================================================
	// 特性检测（替代 browser.js 里我们实际用到的那部分）
	// ======================================================================
	var canTransition = (function () {
		var el = document.createElement('div');
		var s = el.style;
		return 'transition' in s || 'WebkitTransition' in s || 'MozTransition' in s;
	})();

	// ======================================================================
	// 首屏动画：load 后移除 is-preload
	// ======================================================================
	if (canTransition) {
		if (document.readyState === 'complete') {
			setTimeout(function () { body.classList.remove('is-preload'); }, 100);
		} else {
			window.addEventListener('load', function () {
				setTimeout(function () { body.classList.remove('is-preload'); }, 100);
			});
		}

		// resize 期间禁用过渡，避免抖动
		var resizeTimer;
		window.addEventListener('resize', function () {
			clearTimeout(resizeTimer);
			body.classList.add('is-resizing');
			resizeTimer = setTimeout(function () {
				body.classList.remove('is-resizing');
			}, 100);
		});
	} else {
		body.classList.remove('is-preload');
	}

	// ======================================================================
	// 面板（MENU 抽屉）：原主题用 jQuery 自定义事件实现，
	// 这里用普通 class 切换 + 事件委托。
	// ======================================================================
	var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));

	function hideAllPanels() {
		panels.forEach(function (p) {
			p.classList.remove('active');
		});
		document.querySelectorAll('[data-panel-toggle]').forEach(function (t) {
			t.classList.remove('active');
		});
		body.classList.remove('content-active');
	}

	panels.forEach(function (panel) {
		// 关闭按钮
		var closer = document.createElement('div');
		closer.className = 'closer';
		closer.addEventListener('click', function (e) {
			e.stopPropagation();
			hideAllPanels();
		});
		panel.appendChild(closer);

		// 点击面板内部不冒泡到 body（否则会触发「点外部关闭」）
		panel.addEventListener('click', function (e) {
			e.stopPropagation();
		});

		// 对应的切换链接（href="#footer" 之类）
		var toggles = document.querySelectorAll('[href="#' + panel.id + '"]');
		Array.prototype.forEach.call(toggles, function (t) {
			t.setAttribute('data-panel-toggle', '1');
			t.removeAttribute('href');
			t.style.cursor = 'pointer';
			t.addEventListener('click', function (e) {
				e.preventDefault();
				e.stopPropagation();
				var isActive = panel.classList.contains('active');
				hideAllPanels();
				if (!isActive) {
					panel.classList.add('active');
					t.classList.add('active');
					body.classList.add('content-active');
				}
			});
		});
	});

	// 点击空白处 / ESC 关闭面板
	body.addEventListener('click', function () {
		if (body.classList.contains('content-active')) hideAllPanels();
	});
	window.addEventListener('keyup', function (e) {
		if (e.keyCode === 27 && body.classList.contains('content-active')) {
			hideAllPanels();
		}
	});

	// ======================================================================
	// 页头链接：非锚点链接统一用 JS 跳转（保持主题原始行为）
	// ======================================================================
	var header = document.getElementById('header');
	if (header) {
		Array.prototype.forEach.call(header.querySelectorAll('a'), function (a) {
			var href = a.getAttribute('href');
			if (!href || href.charAt(0) === '#') return;
			a.removeAttribute('href');
			a.style.cursor = 'pointer';
			a.addEventListener('click', function (e) {
				e.preventDefault();
				e.stopPropagation();
				window.location.href = href;
			});
		});
	}

	// ======================================================================
	// 页脚版权行：medium 断点下移到最后一个兄弟节点之后
	// ======================================================================
	var footer = document.getElementById('footer');
	if (footer && window.matchMedia) {
		var mqMedium = window.matchMedia('(max-width: 980px)');
		Array.prototype.forEach.call(footer.querySelectorAll('.copyright'), function (el) {
			var parent = el.parentNode;
			var lastParent = parent.parentNode.lastElementChild;
			function apply() {
				if (mqMedium.matches) {
					if (el.parentNode !== lastParent) lastParent.appendChild(el);
				} else {
					if (el.parentNode !== parent) parent.appendChild(el);
				}
			}
			apply();
			if (mqMedium.addEventListener) mqMedium.addEventListener('change', apply);
			else if (mqMedium.addListener) mqMedium.addListener(apply);
		});
	}

	// ======================================================================
	// 缩略图：把 <img> 的 data-src 提升为父级 .image 的背景图
	// ======================================================================
	var main = document.getElementById('main');
	if (!main) return;

	var thumbs = Array.prototype.slice.call(main.querySelectorAll(':scope > .thumb'));

	thumbs.forEach(function (thumb) {
		var image = thumb.querySelector('.image');
		if (!image) return;
		var img = image.querySelector('img');
		if (!img) return;

		lazyBackground(image, img.getAttribute('data-src') || img.getAttribute('src'));

		// data-position → background-position
		var pos = img.getAttribute('data-position');
		if (pos) image.style.backgroundPosition = pos;

		// 原 <img> 隐藏（仅作为数据载体）
		img.style.display = 'none';
	});

	// ======================================================================
	// 灯箱（替代 jquery.poptrox）
	// 保留 .poptrox-popup 等原类名，复用 main.css 中已有的 30 处样式。
	// ======================================================================
	var ZI = 20000;
	var MARGIN = 50;
	var overlay, popup, popupImg, captionEl, loaderEl, closerEl, prevEl, nextEl;
	var currentIndex = -1;
	var links = [];
	var isOpen = false;

	function items() {
		// 每次打开时重建，兼容 tag 切换后的 DOM 变化
		links = Array.prototype.slice.call(main.querySelectorAll('.thumb > a.image'));
		return links;
	}

	function buildLightbox() {
		if (overlay) return;

		overlay = document.createElement('div');
		overlay.className = 'poptrox-overlay';
		overlay.style.cssText =
			'position:fixed;left:0;top:0;width:100%;height:100%;' +
			'z-index:' + ZI + ';display:none;opacity:0;' +
			'transition:opacity .3s ease;cursor:pointer;';

		popup = document.createElement('div');
		popup.className = 'poptrox-popup';
		popup.style.cssText =
			'position:absolute;overflow:hidden;display:none;' +
			'transition:width .3s ease,height .3s ease,left .3s ease,top .3s ease;';

		popupImg = document.createElement('img');
		popupImg.style.cssText =
			'display:block;width:100%;height:100%;object-fit:contain;' +
			'opacity:0;transition:opacity .3s ease;';
		popup.appendChild(popupImg);

		// 加载指示（复用 main.css 的 .loader，含 spinner 动画）
		loaderEl = document.createElement('div');
		loaderEl.className = 'loader';
		popup.appendChild(loaderEl);

		// 关闭
		closerEl = document.createElement('div');
		closerEl.className = 'closer';
		closerEl.addEventListener('click', function (e) {
			e.stopPropagation();
			closeLightbox();
		});
		popup.appendChild(closerEl);

		// 上一张 / 下一张
		prevEl = document.createElement('div');
		prevEl.className = 'nav-previous';
		prevEl.addEventListener('click', function (e) {
			e.stopPropagation();
			navigate(-1);
		});
		popup.appendChild(prevEl);

		nextEl = document.createElement('div');
		nextEl.className = 'nav-next';
		nextEl.addEventListener('click', function (e) {
			e.stopPropagation();
			navigate(1);
		});
		popup.appendChild(nextEl);

		// 说明文字
		captionEl = document.createElement('div');
		captionEl.className = 'caption';
		popup.appendChild(captionEl);

		overlay.appendChild(popup);

		// 点遮罩空白处关闭
		overlay.addEventListener('click', function () {
			closeLightbox();
		});
		popup.addEventListener('click', function (e) {
			e.stopPropagation();
		});

		document.body.appendChild(overlay);
	}

	function layoutPopup(naturalW, naturalH) {
		var vw = docEl.clientWidth;
		var vh = docEl.clientHeight;
		var m = (vw <= 480) ? 0 : MARGIN;

		var maxW = vw - m * 2 - 100;   // 留出左右导航条
		var maxH = vh - m * 2;

		var w = naturalW;
		var h = naturalH;
		var ratio = Math.min(maxW / w, maxH / h, 1);
		w = Math.round(w * ratio);
		h = Math.round(h * ratio);

		popup.style.width = w + 'px';
		popup.style.height = h + 'px';
		popup.style.left = Math.round((vw - w) / 2) + 'px';
		popup.style.top = Math.round((vh - h) / 2) + 'px';
	}

	function showImage(index) {
		var all = links;
		if (index < 0 || index >= all.length) return;
		currentIndex = index;

		var a = all[index];
		var img = a.querySelector('img');

		// 说明文字：取 <a> 之后的所有兄弟节点 HTML（与原 poptrox caption 回调一致）
		var capHtml = '';
		var sib = a.parentNode.nextElementSibling;
		while (sib) {
			capHtml += sib.outerHTML;
			sib = sib.nextElementSibling;
		}
		captionEl.innerHTML = capHtml;
		captionEl.style.display = capHtml ? '' : 'none';

		// 大图地址：原模板中 <a href> 指向 fulls/
		var fullSrc = a.getAttribute('href');
		var alt = img ? (img.getAttribute('alt') || '') : '';

		// 加载态
		loaderEl.style.display = '';
		popupImg.style.opacity = '0';

		var pre = new Image();
		pre.onload = function () {
			popupImg.src = fullSrc;
			popupImg.alt = alt;
			layoutPopup(pre.naturalWidth, pre.naturalHeight);
			loaderEl.style.display = 'none';
			// 等浏览器绘制一帧后再淡入，避免闪烁
			requestAnimationFrame(function () {
				popupImg.style.opacity = '1';
			});
		};
		pre.onerror = function () {
			loaderEl.style.display = 'none';
			popupImg.style.opacity = '1';
		};
		pre.src = fullSrc;

		// 导航可见性
		prevEl.style.display = all.length > 1 ? '' : 'none';
		nextEl.style.display = all.length > 1 ? '' : 'none';
	}

	function openLightbox(index) {
		buildLightbox();
		items();
		isOpen = true;
		body.classList.add('modal-active');

		overlay.style.display = 'block';
		popup.style.display = 'block';
		// 强制重排后设 opacity，确保过渡生效
		void overlay.offsetWidth;
		overlay.style.opacity = '1';

		showImage(index);

		// 悬停才显示关闭/导航（与原主题一致的交互暗示）
		popup.addEventListener('mouseenter', revealControls);
		popup.addEventListener('mouseleave', concealControls);
		revealControls();
	}

	function revealControls() {
		if (!closerEl) return;
		closerEl.style.opacity = '1';
		prevEl.style.opacity = '1';
		nextEl.style.opacity = '1';
	}

	function concealControls() {
		if (!closerEl) return;
		closerEl.style.opacity = '0';
		prevEl.style.opacity = '0';
		nextEl.style.opacity = '0';
	}

	function closeLightbox() {
		if (!overlay) return;
		isOpen = false;
		body.classList.remove('modal-active');
		overlay.style.opacity = '0';
		setTimeout(function () {
			overlay.style.display = 'none';
			popup.style.display = 'none';
		}, 300);
	}

	function navigate(delta) {
		var all = links;
		if (!all.length) return;
		var next = (currentIndex + delta + all.length) % all.length;
		showImage(next);
	}

	// 绑定缩略图点击
	main.addEventListener('click', function (e) {
		var a = e.target.closest('a.image');
		if (!a || !main.contains(a)) return;
		e.preventDefault();
		e.stopPropagation();

		var all = items();
		var idx = all.indexOf(a);
		if (idx < 0) return;
		openLightbox(idx);
	});

	// 键盘：← → 翻页，ESC 关闭
	window.addEventListener('keydown', function (e) {
		if (!isOpen) return;
		if (e.keyCode === 27) {
			e.preventDefault();
			closeLightbox();
		} else if (e.keyCode === 37) {
			e.preventDefault();
			navigate(-1);
		} else if (e.keyCode === 39) {
			e.preventDefault();
			navigate(1);
		}
	});

	// 窗口尺寸变化时重新排版
	window.addEventListener('resize', function () {
		if (!isOpen || !popupImg.src) return;
		layoutPopup(popupImg.naturalWidth, popupImg.naturalHeight);
	});

	// 滚动回顶部（原主题行为）
	window.scrollTo(0, 0);

})();
