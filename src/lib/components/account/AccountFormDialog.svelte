<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { UserIcon, LockIcon, EyeOff, Eye } from '@lucide/svelte';
	import {
		emptyAccountForm,
		accountToForm,
		buildEmail,
		DEF_EMAIL_EXT,
		userRoles,
		type Account,
		type AccountForm
	} from '#lib/types/accounts.ts';

	type SavePayload = {
		mode: 'create' | 'edit';
		id?: string;
		name: string;
		first: string;
		middle: string;
		last: string;
		email: string;
		password: string;
		role: string;
	};

	let {
		open = $bindable(false),
		account = null,
		accounts,
		onsave
	}: {
		open?: boolean;
		account?: Account | null;
		accounts: Account[];
		onsave: (payload: SavePayload) => void | Promise<void>;
	} = $props();

	let form = $state<AccountForm>(emptyAccountForm());
	let saving = $state(false);
	let submitError = $state('');
	let showPassword = $state(true);
	let emailTouched = $state(false);

	$effect(() => {
		if (open) {
			form = account ? accountToForm(account) : emptyAccountForm();
			emailTouched = account !== null; // never auto-overwrite an existing account's email
			submitError = '';
		}
	});

	$effect(() => {
		if (isEdit || emailTouched) return;
		form.email = buildEmail(form.first, form.last);
	});

	const isEdit = $derived(account !== null);
	const others = $derived(accounts.filter((a) => a.id !== account?.id));

	const fullName = $derived(
		[form.first, form.middle, form.last]
			.map((s) => s.trim())
			.filter(Boolean)
			.join(' ')
	);

	const duplicateEmail = $derived(
		form.email.trim() !== '' &&
			others.some((a) => a.email.toLowerCase() === form.email.trim().toLowerCase())
	);

	const passwordValid = $derived(
		isEdit ? form.password === '' || form.password.length >= 8 : form.password.length >= 8
	);

	const canSave = $derived(
		form.first.trim() !== '' &&
			form.last.trim() !== '' &&
			form.email.trim() !== '' &&
			!duplicateEmail &&
			passwordValid &&
			form.role.trim() !== ''
	);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!canSave || saving) return;
		saving = true;
		submitError = '';
		try {
			await onsave({
				mode: isEdit ? 'edit' : 'create',
				id: account?.id,
				name: fullName,
				first: form.first.trim(),
				middle: form.middle.trim(),
				last: form.last.trim(),
				email: form.email.trim().toLowerCase(),
				password: form.password,
				role: form.role
			});
			open = false;
		} catch (err) {
			submitError = err instanceof Error ? err.message : 'Could not save the account.';
		} finally {
			saving = false;
		}
	}

	const inputCls = 'focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-0';
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="border-t-4 border-t-red-700 sm:max-w-[480px]">
		<Dialog.Header>
			<Dialog.Title class="text-xl font-bold text-gray-900">
				{isEdit ? 'Edit account' : 'Create account'}
			</Dialog.Title>
			<Dialog.Description>
				{isEdit
					? 'Update this account. Leave the password blank to keep it unchanged.'
					: 'Create a new account and assign a role.'}
			</Dialog.Description>
		</Dialog.Header>

		<form onsubmit={submit} class="space-y-4 py-2">
			<div class="flex items-center gap-2 border-b border-gray-100 pb-2">
				<UserIcon class="h-4 w-4 text-red-700" />
				<h3 class="text-sm font-semibold text-gray-900">Account details</h3>
			</div>

			<div class="space-y-2">
				<Label for="first">Full name <span class="text-red-600">*</span></Label>
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<Input
						id="first"
						bind:value={form.first}
						placeholder="First name"
						autocomplete="given-name"
						required
						class={inputCls}
					/>
					<Input
						id="middle"
						bind:value={form.middle}
						placeholder="Middle name"
						autocomplete="additional-name"
						aria-label="Middle name"
						class={inputCls}
					/>
					<Input
						id="last"
						bind:value={form.last}
						placeholder="Last name"
						autocomplete="family-name"
						aria-label="Last name"
						required
						class={inputCls}
					/>
				</div>
			</div>

			<div class="space-y-2">
				<Label for="email">Email <span class="text-red-600">*</span></Label>
				<Input
					id="email"
					type="email"
					bind:value={form.email}
					oninput={(e) => (emailTouched = e.currentTarget.value !== '')}
					placeholder={`firstname.lastname${DEF_EMAIL_EXT}`}
					required
					aria-invalid={duplicateEmail}
					readonly
					class={inputCls}
				/>
				{#if duplicateEmail}
					<p class="text-xs text-red-600">An account with this email already exists.</p>
				{/if}
				{#if isEdit}
					<p class="text-xs text-gray-500">Changing the email will reset verification.</p>
				{/if}
			</div>

			<div class="space-y-2">
				<Label for="password">
					Password
					{#if !isEdit}<span class="text-red-600">*</span>{/if}
				</Label>
				<div class="relative">
					<LockIcon
						class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
					/>
					<Input
						id="password"
						type={showPassword ? 'text' : 'password'}
						bind:value={form.password}
						placeholder={isEdit ? 'Leave blank to keep current' : 'At least 8 characters'}
						class="pr-10 pl-9 {inputCls}"
						autocomplete="new-password"
					/>
					<button
						type="button"
						onclick={() => (showPassword = !showPassword)}
						class="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-gray-400 transition-colors hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
						aria-label={showPassword ? 'Hide password' : 'Show password'}
						aria-pressed={showPassword}
					>
						{#if showPassword}
							<EyeOff class="h-4 w-4" />
						{:else}
							<Eye class="h-4 w-4" />
						{/if}
					</button>
				</div>
				{#if form.password && form.password.length < 8}
					<p class="text-xs text-red-600">Password must be at least 8 characters.</p>
				{/if}
			</div>

			<div class="space-y-2">
				<Label for="role">Role <span class="text-red-600">*</span></Label>
				<Select.Root type="single" bind:value={form.role}>
					<Select.Trigger id="role" class="w-full">
						{form.role || 'Select role'}
					</Select.Trigger>
					<Select.Content>
						{#each userRoles as r (r)}
							<Select.Item value={r}>{r}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>

			{#if submitError}
				<div
					role="alert"
					class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
				>
					{submitError}
				</div>
			{/if}

			<Dialog.Footer class="flex justify-end gap-2 border-t border-gray-100 pt-4">
				<Dialog.Close
					type="button"
					disabled={saving}
					class={buttonVariants({ variant: 'outline' })}
				>
					Cancel
				</Dialog.Close>
				<Button
					type="submit"
					disabled={!canSave || saving}
					class="bg-red-700 font-semibold text-white hover:bg-red-600 disabled:opacity-50"
				>
					{#if saving}Saving…{:else}{isEdit ? 'Save changes' : 'Create account'}{/if}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
