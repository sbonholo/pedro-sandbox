// Close pictures of the player, the cart, a customer, chopping and the camera steering.
export default async ({p, Tk, S, ok, go}) => {
  const ev = (f, a) => p.evaluate(f, a);
  await Tk(5); await p.click('#bPlay'); await p.waitForTimeout(700); await ev(() => __ss.closeCard());
  await ev(() => { const g = __ss; g.cam.dist = 8; g.cam.pitch = 0.3; g.cam.yaw = 2.6; g.sv.tod = 0.3; }); await Tk(30); await S('c1-player');
  // chop with real frames
  const t = await ev(() => { const t = __ss.place('tree'); return [t.x, t.z]; }); await go(t[0] + 1.4, t[1] + 1.2); await ev(() => { const g = __ss; g.cam.yaw = Math.atan2(g.trees[0].x - g.pl.x, 1); g.sim(1 / 30); g.in.act = true; g.press(); }); await Tk(7, 1 / 30); await S('c2-chop-a'); await Tk(6, 1 / 30); await S('c3-chop-b');
  await ev(() => { const g = __ss; for (let k = 0; k < 90; k++) g.sim(1 / 30); }); await S('c4-falling'); await ev(() => { __ss.in.act = false; });
  await ev(() => { const g = __ss, s = g.sv; s.money = 5000; s.wood = 90; s.tut = 5; s.cart.built = true; s.cart.prog = 1; s.cart.held = false; s.cart.color = 0; s.stock = {van: 12, cho: 12, str: 12}; s.cones = 24; g.cartPos.x = -10; g.cartPos.z = 8; g.cartPos.ry = 0.6; s.cart.x = -10; s.cart.z = 8; g.pl.x = -13; g.pl.z = 6; g.refreshCart(); g.cam.yaw = 0.9; g.cam.dist = 8; g.cam.pitch = 0.32; }); await Tk(40); await S('c5-cart');
  await ev(() => { const g = __ss; g.sv.cart.up = {wheels: 3, cooler: 3, bell: 3, umb: 3, scoop: 3}; g.sv.cart.color = 2; g.refreshCart(); }); await Tk(10); await S('c6-cart-max');
  await go(-11.5, 6.6); await Tk(5); await S('c7-holding');
  // steering: hold the stick forward-left and see the camera swing
  const y0 = await ev(() => __ss.cam.yaw); await ev(() => { const g = __ss; g.cam.manual = -9; g.in.x = -0.6; g.in.y = 0.8; for (let k = 0; k < 60; k++) { g.sim(1 / 30); g.frame(1 / 30); } g.in.x = g.in.y = 0; }); const y1 = await ev(() => __ss.cam.yaw); ok(y1 > y0 + 0.5, 'camera steers left: ' + (y1 - y0).toFixed(2));
  await ev(() => { const g = __ss; g.cam.manual = -9; g.in.x = -1; g.in.y = 0; for (let k = 0; k < 60; k++) { g.sim(1 / 30); g.frame(1 / 30); } g.in.x = g.in.y = 0; }); const y2 = await ev(() => __ss.cam.yaw); ok(Math.abs(y2 - y1) < 0.12, 'walking straight sideways does not turn the camera: ' + (y2 - y1).toFixed(2));
};
