import { createMemoryClient } from '@tevm/memory-client'
import { createImpersonatedTx } from '@tevm/tx'
import { createAddress } from '@tevm/address'
import {
  encodeFunctionData,
  decodeEventLog,
  decodeErrorResult,
  bytesToHex,
  hexToBytes,
  padHex,
  zeroAddress,
} from 'viem'
import contract from './contract.json' with { type: 'json' }
import { addresses, FUND, PRICE, validateRows, dependency } from './project.mjs'

const { abi, runtime } = contract
const to = addresses.LastSeat
export const data = encodeFunctionData({ abi, functionName: 'buy' })
const keys = Object.entries(addresses).map(([k, v]) => [k, createAddress(v)])
const seat = createAddress(to)
const word0 = new Uint8Array(32)

export async function genesis() {
  const client = createMemoryClient()
  await client.tevmReady()
  for (const [name, address] of Object.entries(addresses)) {
    await client.tevmSetAccount(
      name === 'LastSeat'
        ? { address, deployedBytecode: runtime, balance: 0n, nonce: 1n }
        : { address, balance: FUND, nonce: 0n },
    )
  }
  return client
}
async function state(vm) {
  const balances = {},
    nonces = {}
  for (const [name, address] of keys) {
    const account = await vm.stateManager.getAccount(address)
    balances[name] = String(account.balance)
    nonces[name] = String(account.nonce)
  }
  const storage = padHex(bytesToHex(await vm.stateManager.getStorage(seat, word0)), { size: 32 })
  const raw = '0x' + storage.slice(-40)
  const owner = raw === zeroAddress ? null : keys.find(([, a]) => a.toString().toLowerCase() === raw)[0]
  return { balances, nonces, storage, owner }
}

export async function execute(rows) {
  validateRows(rows)
  const issue = dependency(rows)
  if (issue) throw Error(issue)
  const client = await genesis()
  const vm = await client.transport.tevm.getVm()
  let parentBlock = await vm.blockchain.getCanonicalHeadBlock()
  const frames = [],
    start = await state(vm)
  let builder, baseFee
  for (const [i, row] of rows.entries()) {
    if (!builder) {
      const h = parentBlock.header
      baseFee = h.calcNextBaseFee()
      builder = await vm.buildBlock({
        parentBlock,
        headerData: {
          timestamp: h.timestamp + 12n,
          number: h.number + 1n,
          gasLimit: h.gasLimit,
          baseFeePerGas: baseFee,
        },
        blockOpts: { freeze: false, setHardfork: false, putBlockIntoBlockchain: false, common: vm.common },
      })
    }
    const from = addresses[row.sender]
    const tx = createImpersonatedTx(
      {
        impersonatedAddress: createAddress(from),
        to: seat,
        nonce: BigInt(row.nonce),
        value: PRICE,
        gasLimit: 100000n,
        data: hexToBytes(data),
        maxFeePerGas: baseFee,
        maxPriorityFeePerGas: 0n,
      },
      { common: vm.common.ethjsCommon, freeze: false },
    )
    // This fixture has no subcalls. Consecutive pre-op gas readings give
    // exact per-op costs, including dynamic memory/storage costs.
    const steps = []
    function trace({ pc, opcode, gasLeft }) {
      steps.push({ pc, op: opcode.name, left: String(gasLeft) })
    }
    vm.evm.events.on('step', trace)
    let result
    try {
      result = await builder.addTransaction(tx)
    } finally {
      vm.evm.events.off('step', trace)
    }
    const { receipt, execResult, totalGasSpent } = result
    const executionGas = execResult.executionGasUsed
    const intrinsic = totalGasSpent - executionGas
    const remaining = BigInt(steps[0].left) - executionGas
    steps.forEach((step, j) => {
      step.cost = String(BigInt(step.left) - BigInt(steps[j + 1]?.left ?? remaining))
    })
    const output = bytesToHex(execResult.returnValue)
    const logs = receipt.logs.map(([addr, topics, raw]) => {
      const log = {
        address: bytesToHex(addr),
        topics: topics.map((bytes) => bytesToHex(bytes)),
        data: bytesToHex(raw),
      }
      const { args, eventName } = decodeEventLog({ ...log, abi })
      return { ...log, eventName, buyer: args.buyer, price: String(args.price) }
    })
    let error = null
    if (!receipt.status) {
      const { errorName, args } = decodeErrorResult({ abi, data: output })
      error = { name: errorName, argument: String(args[0]) }
    }
    frames.push({
      sender: row.sender,
      nonce: row.nonce,
      from,
      to,
      data,
      value: String(PRICE),
      block: String(parentBlock.header.number + 1n),
      status: receipt.status,
      gas: String(totalGasSpent),
      gasPrice: String(baseFee),
      cumulative: String(receipt.cumulativeBlockGasUsed),
      steps,
      intrinsic: String(intrinsic),
      executionGas: String(executionGas),
      output,
      error,
      logs,
      ...(await state(vm)),
    })
    if (!rows[i + 1] || rows[i + 1].split) {
      parentBlock = await builder.build()
      await vm.blockchain.putBlock(parentBlock)
      builder = null
    }
  }
  return { start, frames }
}
export function divergence(a, b) {
  for (let i = 0; i < Math.min(a.frames.length, b.frames.length); i++) {
    const left = a.frames[i].storage,
      right = b.frames[i].storage
    if (left !== right) return { frame: i + 1, slot: 0, left, right }
  }
  return null
}
