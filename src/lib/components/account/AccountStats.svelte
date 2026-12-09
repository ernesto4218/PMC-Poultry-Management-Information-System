<script lang="ts">
	import { type Account, userRoles, isAdminRole } from '#lib/types/accounts.ts';
	import { UsersIcon, ShieldCheckIcon, MailCheckIcon, MailXIcon } from '@lucide/svelte';

	let { rows }: { rows: Account[] } = $props();

	const total = $derived(rows.length);
	const adminCount = $derived(rows.filter((r) => isAdminRole(r.role)).length);
	const verifiedCount = $derived(rows.filter((r) => r.emailVerified).length);
	const unverifiedCount = $derived(total - verifiedCount);

	const roleCounts = $derived.by(() => {
		const m: Record<string, number> = {};
		for (const r of rows) {
			const key = r.role || 'User';
			m[key] = (m[key] ?? 0) + 1;
		}
		return m;
	});

	const roleBarColors: Record<string, string> = {
		Admin: 'bg-red-600',
		Manager: 'bg-amber-500',
		User: 'bg-blue-500'
	};
	function barClass(r: string) {
		return roleBarColors[r] ?? 'bg-gray-400';
	}
</script>

<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
	<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
		<div class="flex items-start justify-between">
			<div>
				<p class="text-xs font-semibold tracking-wider text-gray-500 uppercase">Total Accounts</p>
				<p class="mt-2 text-3xl font-bold text-gray-900">{total}</p>
			</div>
			<div class="rounded-lg bg-red-50 p-2 text-red-700">
				<UsersIcon class="h-5 w-5" />
			</div>
		</div>
		<p class="mt-2 text-xs text-gray-500">{adminCount} admin{adminCount === 1 ? '' : 's'}</p>
	</div>

	<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
		<div class="flex items-start justify-between">
			<div>
				<p class="text-xs font-semibold tracking-wider text-gray-500 uppercase">Admins</p>
				<p class="mt-2 text-3xl font-bold text-gray-900">{adminCount}</p>
			</div>
			<div class="rounded-lg bg-rose-50 p-2 text-rose-700">
				<ShieldCheckIcon class="h-5 w-5" />
			</div>
		</div>
		<p class="mt-2 text-xs text-gray-500">Full access</p>
	</div>

	<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
		<div class="flex items-start justify-between">
			<div>
				<p class="text-xs font-semibold tracking-wider text-gray-500 uppercase">Verified</p>
				<p class="mt-2 text-3xl font-bold text-gray-900">{verifiedCount}</p>
			</div>
			<div class="rounded-lg bg-emerald-50 p-2 text-emerald-700">
				<MailCheckIcon class="h-5 w-5" />
			</div>
		</div>
		<p class="mt-2 text-xs text-gray-500">{unverifiedCount} pending email</p>
	</div>

	<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
		<p class="text-xs font-semibold tracking-wider text-gray-500 uppercase">By Role</p>
		<div class="mt-3 space-y-2">
			{#each userRoles as r (r)}
				{@const count = roleCounts[r] ?? 0}
				{@const pct = total ? (count / total) * 100 : 0}
				<div class="flex items-center gap-2">
					<span class="w-24 shrink-0 font-mono text-[10px] font-semibold text-gray-600">{r}</span>
					<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100">
						<div
							class="h-full rounded-full transition-all duration-300 {barClass(r)}"
							style="width: {pct}%"
						></div>
					</div>
					<span class="w-6 shrink-0 text-right text-xs font-semibold text-gray-700">{count}</span>
				</div>
			{/each}
		</div>
	</div>
</div>
