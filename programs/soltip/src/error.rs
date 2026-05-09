use anchor_lang::prelude::*;

#[error_code]
pub enum ErrorCode {
    #[msg("Custom error message")]
    CustomError,
    #[msg("Tip amount must be greater than zero")]
    InvalidAmount,
    #[msg("Creator wallet does not match registered creator")]
    InvalidCreatorWallet,
}
