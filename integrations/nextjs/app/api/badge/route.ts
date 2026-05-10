/**
 * Copy this file into your Next.js app at `app/api/badge/route.ts`
 * (keep the same path), and copy `integrations/lib` + `integrations/idl` beside it or adjust imports.
 *
 * Env (devnet):
 * - SOLANA_RPC_URL — e.g. https://api.devnet.solana.com
 * - BADGE_TREE_AUTHORITY_SECRET — JSON byte array of the keypair that created the Merkle tree (same as `treeAuthority` in create-badge-tree script)
 * - BADGE_MERKLE_TREE — Merkle tree public key (base58) printed by the script
 * - BADGE_API_KEY (optional) — if set, require header `x-badge-api-key`
 */
import { Keypair, PublicKey } from '@solana/web3.js';
import { mintBadgeCompressedNft } from '../../../../lib/cnft-badge-mint';

export const runtime = 'nodejs';

function loadTreeAuthority(): Keypair {
  const raw = process.env.BADGE_TREE_AUTHORITY_SECRET;
  if (!raw) {
    throw new Error('BADGE_TREE_AUTHORITY_SECRET is not set');
  }
  const arr = JSON.parse(raw) as number[];
  return Keypair.fromSecretKey(Uint8Array.from(arr));
}

function getMerkleTree(): PublicKey {
  const s = process.env.BADGE_MERKLE_TREE;
  if (!s) {
    throw new Error('BADGE_MERKLE_TREE is not set');
  }
  return new PublicKey(s);
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.BADGE_API_KEY;
    if (apiKey) {
      const provided = request.headers.get('x-badge-api-key');
      if (provided !== apiKey) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const rpc = process.env.SOLANA_RPC_URL ?? 'https://api.devnet.solana.com';
    const body = (await request.json()) as {
      leafOwner: string;
      name: string;
      symbol?: string;
      metadataUri: string;
    };

    if (!body?.leafOwner || !body?.name || !body?.metadataUri) {
      return Response.json(
        { error: 'Expected leafOwner, name, metadataUri in JSON body' },
        { status: 400 },
      );
    }

    const treeAuthority = loadTreeAuthority();
    const merkleTree = getMerkleTree();
    const leafOwner = new PublicKey(body.leafOwner);

    const result = await mintBadgeCompressedNft({
      rpcUrl: rpc,
      treeAuthority,
      merkleTree,
      leafOwner,
      name: body.name,
      symbol: body.symbol ?? 'BADGE',
      metadataUri: body.metadataUri,
    });

    return Response.json({
      ok: true,
      ...result,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
