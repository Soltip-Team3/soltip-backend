/**
 * Creates a new devnet Bubblegum Merkle tree (prints `merkleTree` for `BADGE_MERKLE_TREE`).
 * Do not run again unless you deliberately want a second tree — one tree is enough for badges.
 *
 * Still to do (off-git / other roles):
 * - You: hand Role 3 `BADGE_MERKLE_TREE` + tree authority secret (password manager / Vercel); never commit keypair files or `.env`.
 * - Role 3: set server env — `BADGE_MERKLE_TREE`, `BADGE_TREE_AUTHORITY_SECRET`, `SOLANA_RPC_URL`, optional `BADGE_API_KEY`.
 * - Role 2: copy badge API + lib from `integrations/` (see `integrations/README.md`); no tree secret in the browser.
 *
 * If this script errors after send, the tx may still finalize — check Explorer for the signature; use a dedicated devnet `SOLANA_RPC_URL` on retry.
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
