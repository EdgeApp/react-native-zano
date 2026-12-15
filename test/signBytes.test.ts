import { strict as assert } from 'assert'

import { CppBridge } from '../src/CppBridge'
import {
  FAKE_SIGNATURE,
  FAKE_SPEND_KEY,
  FakeState,
  makeFakeZanoModule
} from './fakeZanoModule'

const makeState = (): FakeState => ({
  calls: [],
  files: new Map()
})

describe('signBytes', () => {
  it('sends the bytes to sign_message as base64', async () => {
    const state = makeState()
    const bridge = new CppBridge(makeFakeZanoModule(state))

    // A zero byte and a high byte, which a plain string would not carry:
    const result = await bridge.signBytes(1, Uint8Array.from([0, 0x7f, 0xff]))

    assert.deepEqual(result, { sig: FAKE_SIGNATURE, pkey: FAKE_SPEND_KEY })
    assert.deepEqual(state.signRequests, [{ buff: 'AH//' }])
    assert.ok(state.calls[0].startsWith('asyncCall(invoke,1,'))
  })

  it('signs text as its UTF-8 bytes', async () => {
    const state = makeState()
    const bridge = new CppBridge(makeFakeZanoModule(state))

    await bridge.signBytes(1, Uint8Array.from(Buffer.from('Zano', 'utf8')))

    assert.deepEqual(state.signRequests, [{ buff: 'WmFubw==' }])
  })

  it('throws the wallet RPC error', async () => {
    const state = makeState()
    state.signResult = {
      id: 0,
      jsonrpc: '2.0',
      error: { code: -1, message: 'WALLET_WRONG_ID' }
    }
    const bridge = new CppBridge(makeFakeZanoModule(state))

    await assert.rejects(bridge.signBytes(9, Uint8Array.from([1])), {
      name: 'ZanoError',
      message: '-1 WALLET_WRONG_ID'
    })
  })
})
