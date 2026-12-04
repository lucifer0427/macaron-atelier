// Customer Order Challenge system for Macaron Atelier

const CUSTOMERS = [
  { id: 'sophie', icon: '👒', zh: '巴黎貴婦蘇菲', en: 'Lady Sophie', ja: 'パリのマダム・ソフィ' },
  { id: 'leo', icon: '🎨', zh: '藝術家雷歐', en: 'Artist Leo', ja: '画家レオ' },
  { id: 'momo', icon: '🎀', zh: '甜點控桃桃', en: 'Sweet-tooth Momo', ja: 'スイーツ好きモモ' },
  { id: 'chef', icon: '👨‍🍳', zh: '美食評論家', en: 'Food Critic', ja: 'グルメ評論家' },
  { id: 'imp', icon: '😈', zh: '惡作劇小鬼', en: 'Mischief Imp', ja: 'いたずら小悪魔' }
];

const FLAVORS = ['vanilla', 'strawberry', 'matcha', 'chocolate', 'lavender', 'charcoal'];
const FILLINGS = ['ganache', 'raspberry', 'saltedCaramel', 'pistachio', 'lemonCurd'];
const GARNISHES = ['goldLeaf', 'sprinkles', 'berryCrunch', 'powderedSugar', 'icing'];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateOrder() {
  const customer = pick(CUSTOMERS);
  const isChaos = customer.id === 'imp' && Math.random() < 0.7;

  if (isChaos) {
    return {
      customer,
      flavor: Math.random() < 0.5 ? 'charcoal' : pick(FLAVORS),
      filling: 'wasabi',
      garnish: pick(GARNISHES),
      requirePerfectCraft: false,
      isChaos: true
    };
  }

  return {
    customer,
    flavor: pick(FLAVORS),
    filling: pick(FILLINGS),
    garnish: pick(GARNISHES),
    requirePerfectCraft: true,
    isChaos: false
  };
}

export function evaluateOrder(order, state, ending) {
  const checks = [
    { key: 'flavor', ok: state.flavor === order.flavor },
    { key: 'filling', ok: state.filling === order.filling && state.fillingAmount > 10 },
    { key: 'garnish', ok: state.garnishes.includes(order.garnish) }
  ];

  if (order.requirePerfectCraft) {
    const craftOk = !state.cracked && state.capped && ending.stars >= 4;
    checks.push({ key: 'craft', ok: craftOk });
  }

  const matched = checks.filter((c) => c.ok).length;
  const total = checks.length;

  let rank = 'C';
  let reward = 20;
  if (matched === total) {
    rank = 'S';
    reward = 150;
  } else if (matched >= total - 1) {
    rank = 'A';
    reward = 90;
  } else if (matched >= 2) {
    rank = 'B';
    reward = 50;
  }

  return { checks, matched, total, rank, reward };
}
