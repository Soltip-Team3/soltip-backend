/**
 * One-off devnet: create Bubblegum Merkle tree (prints `merkleTree` for `BADGE_MERKLE_TREE`).
 * Run from `soltip/` after the tree-authority keypair exists and is funded on devnet.
 *
 * Next — run (pick one), then give Role 3 the printed `merkleTree` + the same keypair secret (password manager / Vercel), never git.
 * Role 3 sets server env: `BADGE_MERKLE_TREE`, `BADGE_TREE_AUTHORITY_SECRET`, `SOLANA_RPC_URL`, optional `BADGE_API_KEY`.
 * Role 2: `/api/badge` + lib only — no tree secret in the browser.
 *
 * If you see `TransactionExpiredBlockheightExceededError` or `socket hang up`, the public devnet RPC timed out.
 * Set `SOLANA_RPC_URL` to a dedicated devnet HTTPS endpoint (Helius, Alchemy, etc.) and run again.
 *
 * PowerShell — keypair file (adjust path):
 *   cd $env:USERPROFILE\Documents\Slynoscode\Solana_Hackathon_26\soltip
 *   $env:SOLANA_RPC_URL = "https://api.devnet.solana.com"
 *   $env:SOLANA_TREE_AUTHORITY_PATH = "C:\path\to\your-badge-tree-authority.json"
 *   npm run create-badge-tree
 *
 * PowerShell — inline secret (paste the whole Solana keypair JSON array on one line):
 *   cd $env:USERPROFILE\Documents\Slynoscode\Solana_Hackathon_26\soltip
 *   $env:SOLANA_RPC_URL = "https://api.devnet.solana.com"
 *   $env:BADGE_TREE_AUTHORITY_SECRET = Get-Content -Raw "C:\path\to\your-badge-tree-authority.json"
 *   npm run create-badge-tree
 */
import 'dotenv/config';
import * as fs from 'fs';
import { Keypair } from '@solana/web3.js';
import { createBadgeTreeOnDevnet } from '../integrations/lib/cnft-badge-mint';

function loadAuthority(): Keypair {
  const path = process.env.SOLANA_TREE_AUTHORITY_PATH;
  if (path) {
    const secret = JSON.parse(fs.readFileSync(path, 'utf8')) as number[];
    return Keypair.fromSecretKey(Uint8Array.from(secret));
  }
  const raw = process.env.BADGE_TREE_AUTHORITY_SECRET;
  if (!raw) {
    throw new Error('Set BADGE_TREE_AUTHORITY_SECRET (json array) or SOLANA_TREE_AUTHORITY_PATH');
  }
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw) as number[]));
}

async function main() {
  const rpc =
    process.env.SOLANA_RPC_URL ??
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL ??
    'https://api.devnet.solana.com';
  const kp = loadAuthority();
  const out = await createBadgeTreeOnDevnet(rpc, kp);
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(out, null, 2));
  // eslint-disable-next-line no-console
  console.log('\nAdd to .env:\nBADGE_MERKLE_TREE=' + out.merkleTree);
}

main().catch((e: unknown) => {
  // eslint-disable-next-line no-console
  console.error(e);
  const err = e as { signature?: string };
  if (typeof err?.signature === 'string') {
    // eslint-disable-next-line no-console
    console.error(
      `\nIf the tx actually landed, check: https://explorer.solana.com/tx/${err.signature}?cluster=devnet`,
    );
  }
  // eslint-disable-next-line no-console
  console.error(
    '\nTip: use a dedicated devnet `SOLANA_RPC_URL` (not only api.devnet.solana.com) if confirmation keeps expiring.',
  );
  process.exit(1);
});
