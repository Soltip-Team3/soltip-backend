use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};

use crate::error::ErrorCode;
use crate::state::Soltip;

#[derive(Accounts)]
pub struct SendTip<'info> {
    #[account(mut)]
    pub supporter: Signer<'info>,
    #[account(mut)]
    pub creator: Account<'info, Soltip>,
    /// CHECK: validated against creator.authority and only receives lamports.
    #[account(mut)]
    pub creator_wallet: UncheckedAccount<'info>,
    pub system_program: Program<'info, System>,
}

pub fn handle_send_tip(ctx: Context<SendTip>, amount: u64) -> Result<()> {
    require!(amount > 0, ErrorCode::InvalidTipAmount);
    require_keys_eq!(
        ctx.accounts.creator_wallet.key(),
        ctx.accounts.creator.authority,
        ErrorCode::InvalidCreatorWallet
    );

    let cpi_accounts = Transfer {
        from: ctx.accounts.supporter.to_account_info(),
        to: ctx.accounts.creator_wallet.to_account_info(),
    };
    let cpi_ctx = CpiContext::new(ctx.accounts.system_program.key(), cpi_accounts);
    transfer(cpi_ctx, amount)?;

    let creator = &mut ctx.accounts.creator;
    creator.tip_amount = amount;
    creator.tip_recipient = ctx.accounts.creator_wallet.key();
    creator.tip_timestamp = Clock::get()?.unix_timestamp;
    Ok(())
}
