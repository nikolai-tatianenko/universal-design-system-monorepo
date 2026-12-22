import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { childEnvironment, hasRequirement, isPortBusy } from './environment.ts';

describe('childEnvironment', () => {
  it('finds Cargo and the Android SDK in their default places', () => {
    const env = childEnvironment({ PATH: '/bin' }, '/home/me', () => true);
    expect(env.PATH).toBe('/bin:/home/me/.cargo/bin');
    expect(env.ANDROID_HOME).toBe('/home/me/Library/Android/sdk');
  });

  it('keeps what the user configured', () => {
    const env = childEnvironment(
      { PATH: '/home/me/.cargo/bin:/bin', ANDROID_HOME: '/sdk' },
      '/home/me',
      () => true,
    );
    expect(env).toMatchObject({
      PATH: '/home/me/.cargo/bin:/bin',
      ANDROID_HOME: '/sdk',
      NX_TUI: 'false',
    });
  });
});

it('leaves the Nx daemon on and keeps our NODE_ENV to ourselves', () => {
  const env = childEnvironment({ NODE_ENV: 'production' }, '/home/me', () => false);
  expect(env.NX_DAEMON).toBeUndefined();
  expect(env.NODE_ENV).toBeUndefined();
});

it('does not force colour, which makes Node warn next to NO_COLOR', () => {
  const env = childEnvironment({ FORCE_COLOR: '1', NO_COLOR: '1' }, '/home/me', () => false);
  expect(env.FORCE_COLOR).toBeUndefined();
  expect(env.NO_COLOR).toBeUndefined();
});

// Some containers have no IPv6 at all: listening on ::1 fails with EAFNOSUPPORT instead of
// binding. The ::1 case then cannot run and is reported as skipped; everywhere IPv6 exists
// (developer machines, GitHub runners) it runs.
const hasIPv6Loopback = await new Promise<boolean>((resolve) => {
  const probe = createServer();
  probe.once('error', () => resolve(false));
  probe.listen(0, '::1', () => probe.close(() => resolve(true)));
});

async function expectSeen(host: string) {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, host, resolve));
  const { port } = server.address() as AddressInfo;
  expect(await isPortBusy(port)).toBe(true);
  await new Promise((resolve) => server.close(resolve));
  expect(await isPortBusy(port)).toBe(false);
}

describe('isPortBusy', () => {
  it('sees a server on 127.0.0.1', () => expectSeen('127.0.0.1'));
  it.skipIf(!hasIPv6Loopback)('sees a server on ::1', () => expectSeen('::1'));
});

describe('hasRequirement', () => {
  let dir = '';
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'dash-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const tool = (name: string, script = '') => {
    writeFileSync(join(dir, name), `#!/bin/sh\n${script}\n`);
    chmodSync(join(dir, name), 0o755);
  };

  it('needs both parts of the Electron binary', () => {
    const electron = join(dir, 'node_modules/electron');
    mkdirSync(join(electron, 'dist'), { recursive: true });
    expect(hasRequirement('electron', dir, {})).toBe(false);
    writeFileSync(join(electron, 'path.txt'), 'Electron');
    expect(hasRequirement('electron', dir, {})).toBe(true);
  });

  it('looks for Cargo on PATH', () => {
    expect(hasRequirement('cargo', dir, { PATH: dir })).toBe(false);
    tool('cargo');
    expect(hasRequirement('cargo', dir, { PATH: dir })).toBe(true);
  });

  it('wants an SDK directory that exists', () => {
    expect(hasRequirement('android', dir, { ANDROID_HOME: join(dir, 'none') })).toBe(false);
    expect(hasRequirement('android', dir, { ANDROID_HOME: dir })).toBe(true);
  });

  it.runIf(process.platform === 'darwin').each([
    ['/Library/Developer/CommandLineTools', false],
    ['/Applications/Xcode.app/Contents/Developer', true],
  ])('with developer directory %s Xcode is %s', (developerDir, expected) => {
    tool('pod');
    tool('xcode-select', `echo ${developerDir}`);
    expect(hasRequirement('xcode', dir, { PATH: dir })).toBe(expected);
  });
});
