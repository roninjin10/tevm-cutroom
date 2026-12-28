import { readFileSync, writeFileSync } from 'node:fs'
import solc from 'solc'
const filename = 'LastSeat.sol'
const source = readFileSync(new URL('../contracts/' + filename, import.meta.url), 'utf8')
const output = JSON.parse(
  solc.compile(
    JSON.stringify({
      language: 'Solidity',
      sources: { [filename]: { content: source } },
      settings: {
        evmVersion: 'shanghai',
        optimizer: { enabled: true, runs: 200 },
        outputSelection: { '*': { '*': ['abi', 'evm.deployedBytecode.object'] } },
      },
    }),
  ),
)
for (const e of output.errors || []) if (e.severity === 'error') throw Error(e.formattedMessage)
const { abi, evm } = output.contracts[filename].LastSeat
const file = new URL('../src/contract.json', import.meta.url)
const bytes =
  JSON.stringify({ compiler: solc.version(), abi, runtime: '0x' + evm.deployedBytecode.object }, null, 2) +
  '\n'
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== bytes) throw Error('Rebuild contract with npm run compile')
} else writeFileSync(file, bytes)
