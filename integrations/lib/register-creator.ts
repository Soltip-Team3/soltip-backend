/**
 * Call after Supabase (or off-chain) creator signup succeeds so `CreatorProfile` exists for `send_tip` / `send_tip_sol`.
 */
import type { Idl } from '@coral-xyz/anchor';
import { AnchorProvider, Program } from '@coral-xyz/anchor';
import type { Connection, Transaction } from '@solana/web3.js';
import idlJson from '../idl/soltip.json';

const idl = idlJson as Idl;

function noopWallet(pubkey: import('@solana/web3.js').PublicKey) {
  return {
    publicKey: pubkey,
    signTransaction: async <T extends Transaction>(tx: T) => tx,
    signAllTransactions: async <T extends Transaction>(txs: T[]) => txs,
  };
}

/**
 * Returns the `register_creator` instruction to add to a `Transaction` the user signs with their wallet.
 */
export async function appendRegisterCreatorInstruction(
  connection: Connection,
  creatorAuthority: import('@solana/web3.js').PublicKey,
  handle: string,
  transaction: Transaction,
): Promise<void> {
  const provider = new AnchorProvider(connection, noopWallet(creatorAuthority) as never, {
    commitment: 'confirmed',
  });
  const program = new Program(idl, provider);
  const ix = await program.methods.registerCreator(handle).instruction();
  transaction.add(ix);
}

/**
 * Convenience when you already have an Anchor `Program` (e.g. from `useAnchorWallet` + `useMemo`).
 */
export async function registerCreatorInstruction(
  program: Program<Idl>,
  handle: string,
): Promise<import('@solana/web3.js').TransactionInstruction> {
  return program.methods.registerCreator(handle).instruction();
}

export { idl as soltipIdl };
