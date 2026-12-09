<?php
/**
 * Safe default resolver: deterministic sandbox fixtures only.
 * Production integrations should use a contracted, consent-based verification provider.
 * Never return personal phone/email/bank-account details from this adapter.
 */
final class Resolver {
    public function lookup(string $upiId): array {
        $fixtures = [
            'demo@upi' => ['verified' => true, 'display_name' => 'Demo Merchant', 'account_type' => 'merchant', 'source' => 'sandbox'],
            'shop@upi' => ['verified' => true, 'display_name' => 'Sample Shop', 'account_type' => 'merchant', 'source' => 'sandbox'],
        ];
        return $fixtures[$upiId] ?? ['verified'=>false, 'display_name'=>null, 'account_type'=>'unknown', 'source'=>'sandbox'];
    }
}
