// In a fresh profile open ?imgs in a directory of 10,000 images sorted by
// name. Paste this file in the console, then await checkGallery('viewer')
// or await checkGallery('grid'). Reload between tests.
async function checkGallery(mode) {
	const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
	function check(ok, msg) {
		if (!ok)
			throw Error(msg);
	}
	async function until(fn, msg) {
		for (let i = 0; i < 100; i++) {
			if (fn())
				return;
			await wait(50);
		}
		throw Error(msg);
	}
	await until(() => window.thegrid && thegrid.bbox, 'grid unavailable');
	const grid = ebi('ggrid'), cards = grid.children;
	swrite('ganim', 'slideIn');
	swrite('greaddir', 'ltr');
	if (mode == 'grid')
		IPHONE = true;
	await new Promise(resolve => treectl.showmore(10000, resolve));
	await until(() => cards.length == 10000, 'listing did not expand');
	await wait(500);
	const slider = ebi('bbox-slider');
	if (mode == 'grid') {
		const shown = () => Array.from(cards).filter(a => a.offsetWidth);
		const rect = a => a.getBoundingClientRect();
		check(shown().length < 500, 'rendered ' + shown().length + ' cards');
		const h = grid.offsetHeight;
		cards[4].querySelector('span').textContent = 'wrapped name '.repeat(8);
		cards[7].style.minHeight = '410px';
		cards[9].classList.add('sel');
		const tall = grid.offsetHeight;
		check(tall > h + 150, 'test row not tall');
		async function jump(ratio) {
			scrollTo(0, scrollY + rect(grid).top + (grid.offsetHeight - innerHeight) * ratio);
			await wait(350);
			const links = shown();
			check(links.length && links.length < 500, 'unbounded or empty window');
			check(rect(links[0]).top < 5 && rect(links.at(-1)).bottom > innerHeight - 5, 'blank at ' + ratio);
		}
		for (const ratio of [.1, .53, 1, .2, 0]) {
			await jump(ratio);
			check(Math.abs(grid.offsetHeight - tall) <= 1, 'height drift ' + grid.offsetHeight + ' vs ' + tall);
		}
		check(cards[9].classList.contains('sel'), 'lost selection');
		cards[9].classList.remove('sel');
		treectl.dsel = true;
		for (const type of ['mousedown', 'mousemove', 'mouseup']) {
			const pos = type == 'mousedown' ? rect(cards[0]).left + 75 : 0;
			grid.dispatchEvent(new MouseEvent(type, {bubbles: true, clientX: pos, clientY: pos}));
		}
		check(cards[0].classList.contains('sel'), 'drag missed visible files ' + JSON.stringify(rect(cards[0])));
		check(!cards[9999].classList.contains('sel'), 'drag selected hidden files');
		cards[3].click();
		await wait(400);
		baguetteBox.show(8989);
		await wait(400);
		baguetteBox.hide();
		await wait(600);
		check(document.activeElement == cards[8989] && rect(cards[8989]).bottom > 0 &&
			rect(cards[8989]).top < innerHeight, 'did not return to active thumbnail');
		grid.style.width = '260px';
		await wait(300);
		check(grid.offsetHeight > tall * 1.4, 'did not reflow: ' + tall + ' to ' + grid.offsetHeight);
		await jump(1);
		check(cards[9999].offsetWidth, 'last item missing');
		grid.style.width = '';
		await jump(0);
		ebi('gridcrop').click();
		await wait(650);
		await jump(.6);
		await jump(0);
		IPHONE = false;
		thegrid.setdirty();
		await wait(500);
		check(shown().length == 10000 && grid.offsetHeight < tall + 100, 'stale window after rebuild');
		return 'pass';
	}
	async function centered(i) {
		await until(() => slider.querySelector('.vis img')?.naturalWidth, 'image missing');
		await wait(350);
		const image = slider.querySelector('.vis img'), r = image.getBoundingClientRect();
		check(image.src.split('?')[0] == cards[i].href.split('?')[0], 'wrong image ' + i);
		check(r.width && Math.abs(r.left + r.right - innerWidth) < 2, 'off-center ' + i);
		check(slider.querySelector('.vis figcaption').textContent.includes((i + 1) + ' / 10000'), 'caption');
		check(slider.children.length <= 5, 'rendered ' + slider.children.length + ' pages');
	}
	cards[9100].click();
	await centered(9100);
	check(slider.scrollWidth <= 5 * innerWidth, 'wide strip on open');
	let slides = 0;
	slider.addEventListener('transitionend', e => {
		if (e.target == slider && e.propertyName == 'transform')
			slides++;
	});
	ebi('bbox-next').click();
	await centered(9101);
	ebi('bbox-readdir').click();
	await centered(9101);
	ebi('bbox-next').click();
	await centered(9100);
	check(slides == 2, 'expected two slides, saw ' + slides);
	ebi('bbox-readdir').click();
	for (let i = 1; i <= 8; i++) {
		ebi('bbox-next').click();
		await centered(9100 + i);
		check(slider.scrollWidth <= 5 * innerWidth, 'strip grew to ' + slider.scrollWidth);
	}
	check(slides == 10, 'missing animation during long run');
	baguetteBox.show(5000);
	const evicted = slider.querySelector('.vis img');
	baguetteBox.show(9999);
	await centered(9999);
	baguetteBox.show(0);
	await centered(0);
	baguetteBox.hide();
	await wait(450);
	evicted.dispatchEvent(new Event('load'));
	check(!slider.children.length, 'stale pages');
	cards[123].click();
	await centered(123);
	baguetteBox.hide();
	await wait(450);
	return 'pass';
}
