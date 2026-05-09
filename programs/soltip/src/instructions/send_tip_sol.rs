use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};

use crate::error::ErrorCode;
use crate::state::{CreatorProfile, CreatorSolTotals, SupporterStats};

#[derive(Accounts)]
pub struct SendTipSol<'info> {
    /// Creator profile PDA — must already be registered.
    #[account(
        seeds = [b"creator", creator_authority.key().as_ref()],
        bump = creator_profile.bump,
    )]
    pub creator_profile: Account<'info, CreatorProfile>,

    /// CHECK: creator wallet — receives lamports; must match `creator_profile.authority` (validated in handler).
    #[account(mut)]
    pub creator_authority: UncheckedAccount<'info>,

    /// SOL tips use a separate PDA from USDC so `total_tipped` stays in lamports only.
    #[account(
        init_if_needed,
        payer = tipper,
        space = SupporterStats::LEN,
        seeds = [b"supporter_sol", creator_profile.key().as_ref(), tipper.key().as_ref()],
        bump,
    )]
    pub supporter_stats: Account<'info, SupporterStats>,

    /// Per-creator SOL aggregates (lamports) — separate from USDC fields on `CreatorProfile`.
    #[account(
        init_if_needed,
        payer = tipper,
        space = CreatorSolTotals::LEN,
        seeds = [b"creator_sol", creator_profile.key().as_ref()],
        bump,
    )]
    pub creator_sol_totals: Account<'info, CreatorSolTotals>,

    #[account(mut)]
    pub tipper: Signer<'info>,

    pub system_program: Program<'info, System>,
}

/// Native SOL tip: `amount_lamports` transferred from `tipper` to `creator_authority`.
/// Stats use lamports (not USDC micro-units) for this instruction.
pub fn handle_send_tip_sol(ctx: Context<SendTipSol>, amount_lamports: u64) -> Result<()> {
    require!(amount_lamports > 0, ErrorCode::InvalidAmount);

    require_keys_eq!(
        ctx.accounts.creator_authority.key(),
        ctx.accounts.creator_profile.authority,
        ErrorCode::InvalidCreatorWallet
    );

    let cpi_accounts = Transfer {
        from: ctx.accounts.tipper.to_account_info(),
        to: ctx.accounts.creator_authority.to_account_info(),
    };
    transfer(
        CpiContext::new(ctx.accounts.system_program.key(), cpi_accounts),
        amount_lamports,
    )?;

    let stats = &mut ctx.accounts.supporter_stats;
    if stats.creator == Pubkey::default() {
        stats.creator = ctx.accounts.creator_profile.key();
        stats.tipper = ctx.accounts.tipper.key();
        stats.bump = ctx.bumps.supporter_stats;
    }
    stats.total_tipped = stats.total_tipped.saturating_add(amount_lamports);
    stats.tip_count = stats.tip_count.saturating_add(1);
    stats.badge_level = SupporterStats::compute_badge_level_lamports(stats.total_tipped);

    let sol_totals = &mut ctx.accounts.creator_sol_totals;
    if sol_totals.creator_profile == Pubkey::default() {
        sol_totals.creator_profile = ctx.accounts.creator_profile.key();
        sol_totals.bump = ctx.bumps.creator_sol_totals;
    } else {
        require_keys_eq!(
            sol_totals.creator_profile,
            ctx.accounts.creator_profile.key(),
            ErrorCode::InvalidCreatorWallet
        );
    }
    sol_totals.total_lamports = sol_totals
        .total_lamports
        .saturating_add(amount_lamports);
    sol_totals.tip_count = sol_totals.tip_count.saturating_add(1);

    msg!(
        "SOL tip: {} lamports → creator {} | badge level: {} | creator SOL total: {}",
        amount_lamports,
        ctx.accounts.creator_profile.authority,
        stats.badge_level,
        sol_totals.total_lamports
    );

    Ok(())
}
