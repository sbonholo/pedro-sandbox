// First look: title, start, the camp, the market, the beach.
export default async ({p, Tk, S, ok, go}) => {
  await Tk(10); await S('1-title');
  await p.click('#bPlay'); await Tk(20); await S('2-start');
  await p.evaluate(() => __ss.closeCard()); await Tk(30); await S('3-camp');
};
