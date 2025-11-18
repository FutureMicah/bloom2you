import { supabase } from "@/integrations/supabase/client";

export interface AuditLogDetails {
  before?: any;
  after?: any;
  reason?: string;
  metadata?: Record<string, any>;
}

/**
 * Logs admin actions to the ncf_action_logs table
 * Required for compliance, forensics, and detecting insider threats
 */
export const logAdminAction = async (
  actionKey: string,
  details: AuditLogDetails
): Promise<void> => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      console.error("Cannot log action: No authenticated user");
      return;
    }

    const { error } = await supabase.from("ncf_action_logs").insert({
      admin_id: user.id,
      action_key: actionKey,
      old_value: details.before ? JSON.stringify(details.before) : null,
      new_value: details.after ? JSON.stringify(details.after) : null,
      note: details.reason || null,
    });

    if (error) {
      console.error("Failed to log admin action:", error);
    }
  } catch (error) {
    console.error("Error in logAdminAction:", error);
  }
};

// Helper functions for common admin actions
export const logBalanceChange = async (
  userId: string,
  oldBalance: number,
  newBalance: number,
  reason: string
) => {
  await logAdminAction("balance_update", {
    before: { user_id: userId, balance: oldBalance },
    after: { user_id: userId, balance: newBalance },
    reason,
  });
};

export const logPremiumStatusChange = async (
  userId: string,
  oldStatus: boolean,
  newStatus: boolean
) => {
  await logAdminAction("premium_status_change", {
    before: { user_id: userId, is_premium: oldStatus },
    after: { user_id: userId, is_premium: newStatus },
  });
};

export const logWithdrawalApproval = async (
  withdrawalId: string,
  userId: string,
  amount: number,
  status: string
) => {
  await logAdminAction("withdrawal_approval", {
    before: { withdrawal_id: withdrawalId, status: "pending" },
    after: { withdrawal_id: withdrawalId, status },
    metadata: { user_id: userId, amount },
  });
};

export const logDepositApproval = async (
  depositId: string,
  userId: string,
  amount: number,
  status: string
) => {
  await logAdminAction("deposit_approval", {
    before: { deposit_id: depositId, status: "pending" },
    after: { deposit_id: depositId, status },
    metadata: { user_id: userId, amount },
  });
};
