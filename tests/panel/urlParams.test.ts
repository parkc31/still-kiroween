import { parseDemoUrlParams } from '../../src/panel/urlParams';

describe('demo URL parameters', () => {
  it('parses supported recording parameters', () => {
    expect(parseDemoUrlParams('?sample=haunted-demo&rot=1&seconds=20&replay=demo&select=fake-dead-path&haunt=0.4&view=scene')).toEqual({
      sample: 'haunted-demo',
      rot: true,
      seconds: 20,
      replay: 'demo',
      select: 'fake-dead-path',
      haunt: 0.4,
      view: 'scene',
    });
  });

  it('accepts explicit scene and sidebar views for recording and regression links', () => {
    expect(parseDemoUrlParams('?view=scene')).toEqual({ view: 'scene' });
    expect(parseDemoUrlParams('?view=sidebar')).toEqual({ view: 'sidebar' });
  });

  it('ignores unsupported, malformed, and repeated values', () => {
    expect(parseDemoUrlParams(
      '?sample=<script>&rot=yes&seconds=-2&replay=demo%2Fescape&select=%3Cimg%3E&sample=christmas-ready',
    )).toEqual({});
  });

  it('accepts screenshot haunt endpoints and decimal values', () => {
    expect(parseDemoUrlParams('?haunt=0')).toEqual({ haunt: 0 });
    expect(parseDemoUrlParams('?haunt=0.625')).toEqual({ haunt: 0.625 });
    expect(parseDemoUrlParams('?haunt=1.0')).toEqual({ haunt: 1 });
  });

  it.each(['-0.1', '1.01', 'NaN', '1e-1', '', '0.2&haunt=0.3'])(
    'rejects an invalid or repeated haunt value: %s',
    (value) => {
      expect(parseDemoUrlParams(`?haunt=${value}`)).toEqual({});
    },
  );

  it('caps a recording duration and treats rot=0 as disabled', () => {
    expect(parseDemoUrlParams('?seconds=999999&rot=0')).toEqual({
      seconds: 120,
      rot: false,
    });
  });
});
