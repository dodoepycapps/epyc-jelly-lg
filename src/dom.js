export function h(tag, props, ...children) {
	const el = document.createElement(tag);
	Object.keys(props || {}).forEach(key => {
		const value = props[key];
		if (value === undefined || value === null || value === false) return;
		if (key === 'class') el.className = value;
		else if (key === 'style') Object.assign(el.style, value);
		else if (key.slice(0, 2) === 'on') el.addEventListener(key.slice(2), value);
		else el.setAttribute(key, value === true ? '' : value);
	});
	return add(el, children);
}
export function add(el, children) {
	[].concat(children).forEach(child => {
		if (Array.isArray(child)) add(el, child);
		else if (child || child === 0) el.appendChild(child.nodeType ? child : document.createTextNode(String(child)));
	});
	return el;
}
export function fill(el, ...children) {
	el.textContent = '';
	return add(el, children);
}
/** A picture that leaves its place empty when there is none or it fails. */
export function picture(url, cls) {
	if (!url) return null;
	const el = h('img', { class: cls, alt: '', loading: 'lazy' });
	el.addEventListener('load', () => el.classList.add('loaded'));
	el.addEventListener('error', () => el.remove());
	el.src = url;
	return el;
}
