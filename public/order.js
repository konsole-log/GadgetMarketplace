const box = document.getElementById('order');
const params = new URLSearchParams(location.search);

function show(state, title, message, extra = []) {
  box.className = `order-status is-${state}`;
  box.replaceChildren(
    el('h1', {}, title),
    el('p', { class: 'lead' }, message),
    ...extra
  );
}

function itemsList(order) {
  return el('div', { class: 'receipt' },
    ...order.items.map((i) =>
      el('div', { class: 'summary-row' }, el('span', {}, `${i.name} × ${i.qty}`), el('span', {}, formatNpr(i.unit_price * i.qty)))
    ),
    el('div', { class: 'summary-row summary-total' }, el('span', {}, 'Paid'), el('strong', {}, formatNpr(order.total)))
  );
}

async function load(attempt = 0) {
  const id = params.get('id');
  if (!id) {
    return show('failed', 'We couldn’t find that order',
      'The payment link was incomplete. If eSewa charged you, contact us with the time of payment.',
      [el('a', { href: '/', class: 'button button-ink' }, 'Back to shop')]);
  }

  try {
    const order = await api(`/api/orders/${encodeURIComponent(id)}`);
    const firstName = order.customerName.split(' ')[0];

    if (order.status === 'paid') {
      Cart.clear();
      show('paid', `Thanks, ${firstName}. It’s paid.`,
        'We’ve got your order and will call you before delivery.', [
          itemsList(order),
          el('p', { class: 'muted small' }, 'Order reference: ', el('code', {}, order.id.slice(0, 12).toUpperCase())),
          el('a', { href: '/', class: 'button button-ink' }, 'Keep shopping'),
        ]);
    } else if (order.status === 'failed') {
      show('failed', 'The payment didn’t go through',
        'No money was taken. Your cart is still saved, so you can try again.', [
          el('a', { href: '/checkout.html', class: 'button button-ink' }, 'Try again'),
          el('a', { href: '/', class: 'button button-line' }, 'Back to shop'),
        ]);
    } else if (attempt < 5) {
      show('pending', 'Waiting for eSewa…', 'This usually takes a few seconds.');
      setTimeout(() => load(attempt + 1), 3000);
    } else {
      show('pending', 'Still waiting for eSewa',
        'eSewa hasn’t confirmed this payment yet. Refresh in a minute, and don’t pay again in the meantime.', [
          el('button', { class: 'button button-ink', onclick: () => location.reload() }, 'Check again'),
        ]);
    }
  } catch (err) {
    show('failed', 'Something went wrong', `${err.message}. Refresh the page to try again.`);
  }
}

load();