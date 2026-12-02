import { parseDemoUrlParams } from '../../src/panel/urlParams';

describe('demo URL parameters', () => {
  it('parses supported recording parameters', () => {
    expect(parseDemoUrlParams('?sample=haunted-demo&rot=1&seconds=20&replay=demo&select=fake-dead-path')).toEqual({
      sample: 'haunted-demo',
      rot: true,
      seconds: 20,
      replay: 'demo',
      select: 'fake-dead-path',
    });
  });

  it('ignores unsupported, malformed, and repeated values', () => {
    expect(parseDemoUrlParams(
      '?sample=<script>&rot=yes&seconds=-2&replay=demo%2Fescape&select=%3Cimg%3E&sample=christmas-ready',
    )).toEqual({});
  });

  it('caps a recording duration and treats rot=0 as disabled', () => {
    expect(parseDemoUrlParams('?seconds=999999&rot=0')).toEqual({
      seconds: 120,
      rot: false,
    });
  });
});
