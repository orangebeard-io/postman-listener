const path = require('node:path');
const { FakeOrangebeard } = require('./support/fakeOrangebeard');

const root = path.resolve(__dirname, '..');
let server;

beforeEach(async () => {
  server = await new FakeOrangebeard().start();
});
afterEach(() => server.stop());

describe.each([
  ['newman', [path.join(__dirname, 'support', 'runNewman.js')]],
  [
    'a Postman CLI report',
    [
      path.join(root, 'bin', 'postmanCliToOrangebeard.js'),
      path.join(__dirname, 'fixtures', 'cli-report.json'),
    ],
  ],
])('%s', (_name, args) => {
  const reported = () => server.requests.filter((r) => !r.path.startsWith('/target/'));

  beforeEach(async () => {
    const { code, output } = await server.run(args, { cwd: __dirname, testset: 'postman tests' });
    expect({ code, output }).toMatchObject({ code: 0 });
  }, 30000);

  it('reports into one run, which is finished last', () => {
    const [start, ...otherStarts] = server.sent('/test-run/start');
    const [finish, ...otherFinishes] = server.sent('/test-run/finish/');
    expect([otherStarts, otherFinishes]).toEqual([[], []]);
    expect(start.body.testSetName).toBe('postman tests');
    expect(finish.path).toContain(start.response);
    expect(reported().at(-1)).toBe(finish);
  });

  it('reports requests as tests in the suite of their folder', () => {
    expect(server.statuses()).toEqual({ 'Get user': 'PASSED', 'Delete user': 'FAILED' });
    const users = server.sent('/suite/start').find((r) => r.body.suiteNames.at(-1) === 'Users');
    expect(server.sent('/test/start').map((r) => r.body.suiteUUID)).toEqual([
      users.response.at(-1).suiteUUID,
      users.response.at(-1).suiteUUID,
    ]);
  });

  it('reports assertions as steps, with the reason of a failure', () => {
    const steps = new Map(server.sent('/step/start').map((r) => [r.response, r.body.stepName]));
    const statuses = server
      .sent('/step/finish/')
      .map((r) => [steps.get(r.path.split('/').pop()), r.body.status]);
    expect(Object.fromEntries(statuses)).toEqual({
      'Status is 200': 'PASSED',
      'Status is 204': 'FAILED',
    });
    const errors = server
      .sent('/log')
      .flatMap((r) => r.body)
      .filter((log) => log.logLevel === 'ERROR');
    expect(errors.map((log) => log.message).join()).toContain('204');
  });
});
