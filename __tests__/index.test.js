// index.js só compõe o app e chama listen: validado sem abrir porta real.
describe('index.js', () => {
  const originalPort = process.env.PORT;
  afterEach(() => {
    jest.resetModules();
    if (originalPort === undefined) delete process.env.PORT; else process.env.PORT = originalPort;
  });

  function load() {
    const listen = jest.fn((port, cb) => cb());
    jest.doMock('../app', () => ({ createApp: () => ({ listen }) }));
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.isolateModules(() => require('../index'));
    return listen;
  }

  test('usa PORT quando definida', () => {
    process.env.PORT = '9999';
    expect(load()).toHaveBeenCalledWith('9999', expect.any(Function));
  });

  test('usa 8080 por padrão', () => {
    delete process.env.PORT;
    expect(load()).toHaveBeenCalledWith(8080, expect.any(Function));
  });
});
