// Runs a small collection with this reporter. The requests go to the fake Orangebeard, which answers anything.
const newman = require('newman');
const OrangebeardReporter = require('../..');

const target = process.env.ORANGEBEARD_ENDPOINT;
const request = (name, test) => ({
  name,
  event: [{ listen: 'test', script: { exec: test, type: 'text/javascript' } }],
  request: { method: 'GET', url: `${target}/target/${name.replace(/ /g, '-')}` },
});
const options = {
  collection: {
    info: {
      name: 'Demo collection',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    item: [
      {
        name: 'Users',
        item: [
          request('Get user', [
            'pm.test("Status is 200", function () { pm.response.to.have.status(200); });',
          ]),
          request('Delete user', [
            'pm.test("Status is 204", function () { pm.response.to.have.status(204); });',
          ]),
        ],
      },
    ],
  },
  environment: { name: 'demo', values: [] },
};

new OrangebeardReporter(
  newman.run(options, (error) => {
    if (error) throw error;
  }),
  {},
  options,
);
