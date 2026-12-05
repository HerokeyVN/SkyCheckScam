// Internal detection types. Only PublicAnalysisResult may reach the UI, and it
// deliberately carries nothing but the three-state status (spec section 12).
export type DetectionStatus = 'warning' | 'no_detection' | 'insufficient_data'
export type PatternCategory =
  | 'authority_claim' | 'external_guarantee' | 'payment_anomaly' | 'identity_impersonation'
  | 'questionable_feedback' | 'transaction_pressure' | 'credential_request' | 'account_linking'
  | 'iap_trade' | 'heart_trade' | 'account_takeover' | 'agreement_change' | 'reputation_claim' | 'service_offer'
export interface LayoutBlock { text: string }
export interface DetectionInput { text: string; sourceType?: string; ocrQuality?: number; blocks?: LayoutBlock[] }
export interface InternalDetection { ruleId: string; category: PatternCategory; strength: 'strong' | 'weak' }
export interface PublicAnalysisResult { status: DetectionStatus }
export interface AnalysisOutcome { public: PublicAnalysisResult; internal: InternalDetection[] }
