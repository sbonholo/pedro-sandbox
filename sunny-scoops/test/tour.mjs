// Pictures of every place at different times of day.
export default async ({p, Tk, S}) => {
  await Tk(5); await p.click('#bPlay'); await p.waitForTimeout(700); await p.evaluate(() => __ss.closeCard()); await Tk(5);
  const at = async (name, x, z, yaw, tod, pitch = 0.5, dist = 14) => { await p.evaluate(([x, z, yaw, tod, pitch, dist]) => { const g = __ss; g.pl.x = x; g.pl.z = z; g.pl.ry = yaw; g.cam.yaw = yaw; g.cam.pitch = pitch; g.cam.dist = dist; g.sv.tod = tod; g.cam.tx = x; g.cam.tz = z; }, [x, z, yaw, tod, pitch, dist]); await Tk(40); await S(name); };
  await at('a-beach-noon', 0, 6, 0, 0.36);
  await at('b-market', 0, -18, Math.PI, 0.3, 0.45, 16);
  await at('c-grove', -52, -30, -2.2, 0.2);
  await at('d-shore', -10, 32, 0.5, 0.5, 0.35, 12);
  await at('e-pier', 69, 60, 0, 0.72, 0.4, 13);
  await at('f-sunset', 20, 10, -0.9, 0.745, 0.3, 16);
  await at('g-night', -6, -2, 0.3, 0.9, 0.45, 16);
  await at('h-camp', -31, -10, Math.PI, 0.15, 0.5, 13);
  await at('i-house-plot', 56, -26, Math.PI * 0.9, 0.4, 0.5, 16);
  await at('j-shop-plot', 34, 16, Math.PI, 0.45, 0.5, 16);
};
