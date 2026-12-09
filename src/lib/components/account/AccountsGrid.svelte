<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { type Account, isAdminRole } from '#lib/types/accounts.ts';
	import {
		PencilIcon,
		Trash2Icon,
		ShieldCheckIcon,
		MailCheckIcon,
		MailXIcon
	} from '@lucide/svelte';

	type Props = {
		paginated: Account[];
		currentUserId: string;
		onedit: (a: Account) => void;
		ondelete: (a: Account) => void;
	};

	let { paginated, currentUserId, onedit, ondelete }: Props = $props();

	const roleStyles: Record<string, string> = {
		Admin: 'bg-red-50 text-red-700 ring-red-200',
		Manager: 'bg-amber-50 text-amber-700 ring-amber-200',
		User: 'bg-blue-50 text-blue-700 ring-blue-200'
	};
	function roleClass(r: string) {
		return roleStyles[r] ?? 'bg-gray-100 text-gray-600 ring-gray-200';
	}
	function fmtDate(d: Date | string) {
		return new Date(d).toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}
</script>

<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
	{#each paginated as a (a.id)}
		{@const isSelf = a.id === currentUserId}
		<div
			class="group relative rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
		>
			<div class="flex items-start justify-between gap-2">
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-1.5">
						<span
							class="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ring-1 ring-inset {roleClass(
								a.role
							)}"
						>
							{a.role || 'User'}
						</span>
						{#if a.emailVerified}
							<span
								class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200 ring-inset"
							>
								<MailCheckIcon class="h-3 w-3" /> Verified
							</span>
						{:else}
							<span
								class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600 ring-1 ring-gray-200 ring-inset"
							>
								<MailXIcon class="h-3 w-3" /> Unverified
							</span>
						{/if}
					</div>
					<h3 class="mt-2 flex items-center gap-1 truncate text-base font-bold text-gray-900">
						{a.name}
						{#if isSelf}
							<span class="text-[10px] font-medium text-gray-400">(you)</span>
						{/if}
					</h3>
					<p class="mt-1 truncate text-xs text-gray-500">{a.email}</p>
				</div>
				<div class="flex gap-0.5 opacity-60 group-hover:opacity-100">
					<Button
						variant="ghost"
						size="icon"
						class="h-7 w-7 text-gray-500 hover:bg-amber-100 hover:text-amber-800"
						aria-label="Edit {a.email}"
						onclick={() => onedit(a)}
					>
						<PencilIcon class="h-3.5 w-3.5" />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						class="h-7 w-7 text-gray-500 hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
						aria-label="Delete {a.email}"
						disabled={isSelf}
						title={isSelf ? "You can't delete your own account." : 'Delete account'}
						onclick={() => ondelete(a)}
					>
						<Trash2Icon class="h-3.5 w-3.5" />
					</Button>
				</div>
			</div>
			<div class="mt-4 grid grid-cols-1 gap-2 border-t border-gray-100 pt-3">
				<div>
					<p class="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Created</p>
					<p class="mt-0.5 text-sm font-bold text-gray-900">{fmtDate(a.createdAt)}</p>
				</div>
			</div>
		</div>
	{/each}
</div>
