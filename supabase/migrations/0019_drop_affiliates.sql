-- The in-house affiliate program was replaced by Affitor. These tables never held real data.
drop function if exists public.pay_affiliate(uuid, int, text);
drop table if exists public.affiliate_commissions;
drop table if exists public.affiliate_payouts;
drop table if exists public.affiliate_clicks;
drop table if exists public.referrals;
drop table if exists public.affiliates;
