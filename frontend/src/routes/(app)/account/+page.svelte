<script lang="ts">
	import { onMount } from 'svelte';
	import { apiFetch, currentUser, type UserAccountDetails, type UserProfile } from '$lib/api';
	import { avatarStore, AVATAR_OPTIONS, type AvatarId } from '$lib/avatars.svelte';
	import { theme } from '$lib/theme.svelte';
	import CartoonAvatar from '$lib/components/CartoonAvatar.svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Progress } from '$lib/components/ui/progress';
	import { Separator } from '$lib/components/ui/separator';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '$lib/components/ui/tabs';
	import {
		User,
		Building2,
		ShieldCheck,
		Palette,
		Sun,
		Moon,
		Copy,
		Check,
		Loader2,
		CheckCircle2,
		AlertCircle,
		Sparkles,
		Lock,
		KeyRound,
		Database
	} from 'lucide-svelte';

	let activeTab = $state('profile');
	let loading = $state(true);
	let account = $state<UserAccountDetails | null>(null);

	// Profile form
	let fullName = $state('');
	let email = $state('');
	let tenantName = $state('');
	let savingProfile = $state(false);
	let profileMsg = $state('');
	let profileErr = $state(false);

	// Password form
	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let savingPassword = $state(false);
	let passwordMsg = $state('');
	let passwordErr = $state(false);

	let copiedField = $state<string | null>(null);

	const canEditWorkspace = $derived(
		$currentUser?.role === 'User' || $currentUser?.role === 'SuperAdmin'
	);

	const quotaPct = $derived(
		account && account.monthlyMessageQuota > 0
			? Math.min(100, Math.round((account.messagesThisMonth / account.monthlyMessageQuota) * 100))
			: 0
	);

	async function loadAccount() {
		loading = true;
		try {
			const details = await apiFetch<UserAccountDetails>('/api/auth/account');
			account = details;
			fullName = details.fullName;
			email = details.email;
			tenantName = details.tenantName;
			avatarStore.loadForUser(details.id);
		} catch {
			if ($currentUser) {
				fullName = $currentUser.fullName;
				email = $currentUser.email;
				tenantName = $currentUser.tenantName;
				avatarStore.loadForUser($currentUser.id);
			}
		} finally {
			loading = false;
		}
	}

	function selectAvatar(id: AvatarId) {
		avatarStore.set(id, account?.id || $currentUser?.id);
	}

	async function saveProfile(e: Event) {
		e.preventDefault();
		savingProfile = true;
		profileMsg = '';
		profileErr = false;
		try {
			const updated = await apiFetch<UserProfile>('/api/auth/profile', {
				method: 'PUT',
				body: JSON.stringify({
					fullName: fullName.trim(),
					email: email.trim(),
					tenantName: canEditWorkspace ? tenantName.trim() : null
				})
			});
			currentUser.set(updated);
			if (account) {
				account = {
					...account,
					fullName: updated.fullName,
					email: updated.email,
					tenantName: updated.tenantName
				};
			}
			profileMsg = 'Profile & workspace settings saved.';
		} catch (err: any) {
			profileErr = true;
			profileMsg = err?.message || 'Failed to update profile.';
		} finally {
			savingProfile = false;
		}
	}

	async function savePassword(e: Event) {
		e.preventDefault();
		passwordMsg = '';
		passwordErr = false;

		if (newPassword.length < 6) {
			passwordErr = true;
			passwordMsg = 'New password must be at least 6 characters.';
			return;
		}
		if (newPassword !== confirmPassword) {
			passwordErr = true;
			passwordMsg = 'New password and confirmation do not match.';
			return;
		}

		savingPassword = true;
		try {
			await apiFetch('/api/auth/password', {
				method: 'PUT',
				body: JSON.stringify({
					currentPassword,
					newPassword
				})
			});
			currentPassword = '';
			newPassword = '';
			confirmPassword = '';
			passwordMsg = 'Password updated successfully.';
		} catch (err: any) {
			passwordErr = true;
			passwordMsg = err?.message || 'Failed to update password.';
		} finally {
			savingPassword = false;
		}
	}

	function copyId(label: string, val: string) {
		navigator.clipboard.writeText(val);
		copiedField = label;
		setTimeout(() => {
			if (copiedField === label) copiedField = null;
		}, 2000);
	}

	onMount(loadAccount);
</script>

<div class="max-w-6xl mx-auto space-y-6">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Account Settings</h1>
			<p class="text-[13px] text-muted-foreground">
				Manage your personal profile, avatar, workspace identity, plan quotas, and security.
			</p>
		</div>
		{#if $currentUser}
			<div class="flex items-center gap-2 shrink-0">
				<Badge variant="brand" class="px-3 py-1 text-xs">
					<Sparkles class="size-3" />
					<span>{$currentUser.planTier} Plan</span>
				</Badge>
				<Badge variant="outline" class="px-3 py-1 text-xs">
					{$currentUser.role}
				</Badge>
			</div>
		{/if}
	</div>

	{#if loading}
		<div class="space-y-5">
			<Skeleton class="h-12 w-full rounded-xl" />
			<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
				<Skeleton class="lg:col-span-7 h-96 rounded-2xl" />
				<Skeleton class="lg:col-span-5 h-96 rounded-2xl" />
			</div>
		</div>
	{:else}
		<Tabs bind:value={activeTab} class="gap-5">
			<TabsList class="grid w-full h-auto grid-cols-2 sm:grid-cols-4 gap-1 p-1.5">
				<TabsTrigger value="profile" class="py-2 gap-2 text-xs">
					<User class="size-3.5 text-sky-600 dark:text-sky-400" />
					<span>Profile</span>
				</TabsTrigger>
				<TabsTrigger value="plan" class="py-2 gap-2 text-xs">
					<Building2 class="size-3.5 text-violet-600 dark:text-violet-400" />
					<span>Plan &amp; Quota</span>
				</TabsTrigger>
				<TabsTrigger value="security" class="py-2 gap-2 text-xs">
					<ShieldCheck class="size-3.5 text-rose-600 dark:text-rose-400" />
					<span>Security</span>
				</TabsTrigger>
				<TabsTrigger value="appearance" class="py-2 gap-2 text-xs">
					<Palette class="size-3.5 text-amber-600 dark:text-amber-400" />
					<span>Appearance</span>
				</TabsTrigger>
			</TabsList>

			<!-- Tab 1: Profile & Cartoon Avatar Picker -->
			<TabsContent value="profile">
				<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
					<Card class="lg:col-span-7 flex flex-col overflow-hidden">
						<CardHeader class="px-6 py-5 border-b border-border/60">
							<div class="flex items-center gap-3.5">
								<div class="size-10 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
									<User class="size-4.5" />
								</div>
								<div class="min-w-0 space-y-0.5">
									<CardTitle class="text-base">Profile &amp; Workspace</CardTitle>
									<CardDescription>
										Update your display name, sign-in email, and organization label.
									</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent class="p-6 flex-1 flex flex-col">
							<form onsubmit={saveProfile} class="flex-1 flex flex-col justify-between gap-6">
								<div class="space-y-5">
									<!-- Active Avatar Banner -->
									<div class="flex items-center gap-4 p-4 rounded-xl bg-muted/40 border border-border/70">
										<CartoonAvatar id={avatarStore.selected} class="size-14 ring-2 ring-border shadow-sm" />
										<div class="min-w-0 space-y-0.5">
											<div class="text-sm font-semibold text-foreground truncate">
												{fullName || $currentUser?.fullName}
											</div>
											<div class="text-xs text-muted-foreground truncate">
												{email || $currentUser?.email}
											</div>
										</div>
									</div>

									{#if profileMsg}
										<div
											class="flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium {profileErr
												? 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400'
												: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'}"
										>
											{#if profileErr}
												<AlertCircle class="size-4 shrink-0" />
											{:else}
												<CheckCircle2 class="size-4 shrink-0" />
											{/if}
											<span>{profileMsg}</span>
										</div>
									{/if}

									<div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
										<div class="space-y-2">
											<Label for="acc-name">Full Name</Label>
											<Input id="acc-name" bind:value={fullName} required placeholder="Your full name" />
										</div>
										<div class="space-y-2">
											<Label for="acc-email">Email Address</Label>
											<Input
												id="acc-email"
												type="email"
												bind:value={email}
												required
												placeholder="you@company.com"
											/>
										</div>
									</div>

									<div class="space-y-2">
										<Label for="acc-tenant">Workspace / Company Name</Label>
										<Input
											id="acc-tenant"
											bind:value={tenantName}
											disabled={!canEditWorkspace}
											placeholder="Company name"
										/>
										{#if !canEditWorkspace}
											<p class="text-[11px] text-muted-foreground">
												Only workspace administrators can rename the organization.
											</p>
										{/if}
									</div>
								</div>

								<div class="pt-5 flex justify-end border-t border-border/60">
									<Button type="submit" disabled={savingProfile} class="px-5">
										{#if savingProfile}
											<Loader2 class="size-4 animate-spin" />
											<span>Saving...</span>
										{:else}
											<span>Save Changes</span>
										{/if}
									</Button>
								</div>
							</form>
						</CardContent>
					</Card>

					<!-- Custom Cartoon Avatar Picker -->
					<Card class="lg:col-span-5 flex flex-col overflow-hidden">
						<CardHeader class="px-6 py-5 border-b border-border/60">
							<div class="flex items-center gap-3.5">
								<div class="size-10 rounded-xl bg-emerald-500/12 text-emerald flex items-center justify-center shrink-0">
									<Sparkles class="size-4.5" />
								</div>
								<div class="min-w-0 space-y-0.5">
									<CardTitle class="text-base">Choose Avatar</CardTitle>
									<CardDescription>
										Pick a cartoonish avatar shown across your dashboard.
									</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent class="p-6 flex-1 flex flex-col justify-between gap-5">
							<div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3">
								{#each AVATAR_OPTIONS as av}
									{@const active = avatarStore.selected === av.id}
									<button
										type="button"
										onclick={() => selectAvatar(av.id)}
										class="group relative flex flex-col items-center gap-2 rounded-2xl border p-3 transition-all duration-150 cursor-pointer {active
											? 'border-brand bg-brand/6 ring-2 ring-brand/20 shadow-xs'
											: 'border-border/80 bg-muted/20 hover:bg-accent/60 hover:border-foreground/20'}"
										aria-pressed={active}
										aria-label="Select {av.label} avatar"
									>
										{#if active}
											<span class="absolute top-2 right-2 size-4 rounded-full bg-brand text-white flex items-center justify-center shadow-xs">
												<Check class="size-2.5" />
											</span>
										{/if}
										<CartoonAvatar
											id={av.id}
											class="size-14 transition-transform duration-150 group-hover:scale-105 shadow-xs"
										/>
										<span class="text-[11px] font-medium truncate w-full text-center {active ? 'text-foreground' : 'text-muted-foreground'}">
											{av.label}
										</span>
									</button>
								{/each}
							</div>

							<div class="pt-4 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
								<span>Saved automatically</span>
								<Badge variant="outline" class="gap-1.5">
									<span class="size-1.5 rounded-full bg-emerald"></span>
									<span>{AVATAR_OPTIONS.find((a) => a.id === avatarStore.selected)?.label}</span>
								</Badge>
							</div>
						</CardContent>
					</Card>
				</div>
			</TabsContent>

			<!-- Tab 2: Plan & Resource Quota -->
			<TabsContent value="plan">
				<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
					<Card class="lg:col-span-7 flex flex-col overflow-hidden">
						<CardHeader class="px-6 py-5 border-b border-border/60">
							<div class="flex items-center gap-3.5">
								<div class="size-10 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
									<Building2 class="size-4.5" />
								</div>
								<div class="min-w-0 space-y-0.5">
									<CardTitle class="text-base">Plan &amp; Monthly Usage</CardTitle>
									<CardDescription>Current subscription tier and visitor message consumption.</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent class="p-6 flex-1 flex flex-col justify-between gap-6">
							<div class="flex items-center justify-between gap-4 p-4 rounded-xl bg-muted/40 border border-border/70">
								<div class="space-y-0.5 min-w-0">
									<div class="text-xs font-medium text-muted-foreground">Active Workspace</div>
									<div class="text-base font-semibold text-foreground truncate">
										{account?.tenantName || $currentUser?.tenantName || 'Workspace'}
									</div>
								</div>
								<Badge variant="success" class="px-3 py-1 shrink-0">
									{account?.planTier || $currentUser?.planTier || 'Starter'}
								</Badge>
							</div>

							<div class="space-y-3">
								<div class="flex items-center justify-between gap-4 text-xs">
									<span class="text-muted-foreground">Monthly Visitor Messages</span>
									<span class="font-mono font-semibold tabular-nums text-foreground">
										{account
											? `${account.messagesThisMonth.toLocaleString()} / ${account.monthlyMessageQuota.toLocaleString()}`
											: 'Available after API restart'}
									</span>
								</div>
								<Progress
									value={account?.messagesThisMonth ?? 0}
									max={account?.monthlyMessageQuota ?? 100}
									class="h-2"
									indicatorClass="bg-brand"
								/>
								<p class="text-xs text-muted-foreground tabular-nums">
									{account
										? `${quotaPct}% of monthly message allowance used this billing cycle.`
										: 'Live quota metrics sync from /api/auth/account.'}
								</p>
							</div>

							<div class="pt-4 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
								<span>Access Role</span>
								<Badge variant="outline">{account?.role || $currentUser?.role || 'Admin'}</Badge>
							</div>
						</CardContent>
					</Card>

					<Card class="lg:col-span-5 flex flex-col overflow-hidden">
						<CardHeader class="px-6 py-5 border-b border-border/60">
							<div class="flex items-center gap-3.5">
								<div class="size-10 rounded-xl bg-blue-500/12 text-brand flex items-center justify-center shrink-0">
									<Database class="size-4.5" />
								</div>
								<div class="min-w-0 space-y-0.5">
									<CardTitle class="text-base">Workspace Details</CardTitle>
									<CardDescription>Resource allowances and registration info.</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent class="p-6 flex-1 flex flex-col justify-between gap-4">
							<div class="space-y-3 text-xs">
								<div class="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-muted/35 border border-border/60">
									<span class="text-muted-foreground">Max Chatbots Allowed</span>
									<span class="font-mono font-semibold tabular-nums text-foreground">
										{account ? account.maxBots : '—'}
									</span>
								</div>
								<div class="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-muted/35 border border-border/60">
									<span class="text-muted-foreground">Max Knowledge Sources</span>
									<span class="font-mono font-semibold tabular-nums text-foreground">
										{account ? account.maxKnowledgeSources : '—'}
									</span>
								</div>
								<div class="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-muted/35 border border-border/60">
									<span class="text-muted-foreground">Workspace Slug</span>
									<span class="font-mono text-foreground">{account?.tenantSlug || '—'}</span>
								</div>
								<div class="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-muted/35 border border-border/60">
									<span class="text-muted-foreground">Member Since</span>
									<span class="tabular-nums text-foreground">
										{account ? new Date(account.createdAtUtc).toLocaleDateString() : '—'}
									</span>
								</div>
							</div>

							<div class="pt-4 border-t border-border/60 text-[11px] text-muted-foreground">
								Need higher quotas? Update tenant limits from Platform Admin.
							</div>
						</CardContent>
					</Card>
				</div>
			</TabsContent>

			<!-- Tab 3: Password & Security -->
			<TabsContent value="security">
				<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
					<Card class="lg:col-span-7 flex flex-col overflow-hidden">
						<CardHeader class="px-6 py-5 border-b border-border/60">
							<div class="flex items-center gap-3.5">
								<div class="size-10 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
									<ShieldCheck class="size-4.5" />
								</div>
								<div class="min-w-0 space-y-0.5">
									<CardTitle class="text-base">Password &amp; Security</CardTitle>
									<CardDescription>
										Keep your admin account protected with a strong password.
									</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent class="p-6 flex-1 flex flex-col">
							<form onsubmit={savePassword} class="flex-1 flex flex-col justify-between gap-6">
								<div class="space-y-5">
									{#if passwordMsg}
										<div
											class="flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium {passwordErr
												? 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400'
												: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'}"
										>
											{#if passwordErr}
												<AlertCircle class="size-4 shrink-0" />
											{:else}
												<CheckCircle2 class="size-4 shrink-0" />
											{/if}
											<span>{passwordMsg}</span>
										</div>
									{/if}

									<div class="space-y-2">
										<Label for="pw-cur">Current Password</Label>
										<Input
											id="pw-cur"
											type="password"
											bind:value={currentPassword}
											required
											placeholder="••••••••"
										/>
									</div>

									<div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
										<div class="space-y-2">
											<Label for="pw-new">New Password</Label>
											<Input
												id="pw-new"
												type="password"
												bind:value={newPassword}
												required
												minlength={6}
												placeholder="Min. 6 characters"
											/>
										</div>
										<div class="space-y-2">
											<Label for="pw-conf">Confirm New Password</Label>
											<Input
												id="pw-conf"
												type="password"
												bind:value={confirmPassword}
												required
												minlength={6}
												placeholder="Repeat new password"
											/>
										</div>
									</div>
								</div>

								<div class="pt-5 flex justify-end border-t border-border/60">
									<Button type="submit" variant="outline" disabled={savingPassword} class="px-5">
										{#if savingPassword}
											<Loader2 class="size-4 animate-spin" />
											<span>Updating...</span>
										{:else}
											<span>Update Password</span>
										{/if}
									</Button>
								</div>
							</form>
						</CardContent>
					</Card>

					<Card class="lg:col-span-5 flex flex-col overflow-hidden">
						<CardHeader class="px-6 py-5 border-b border-border/60">
							<div class="flex items-center gap-3.5">
								<div class="size-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
									<Lock class="size-4.5" />
								</div>
								<div class="min-w-0 space-y-0.5">
									<CardTitle class="text-base">Security Tips</CardTitle>
									<CardDescription>Best practices for protecting admin access.</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent class="p-6 flex-1 flex flex-col justify-between gap-4">
							<div class="space-y-3 text-xs text-muted-foreground">
								<div class="flex items-start gap-3 p-3 rounded-xl bg-muted/35 border border-border/60">
									<KeyRound class="size-4 text-rose-500 shrink-0 mt-0.5" />
									<div>
										<div class="font-medium text-foreground">Use a unique passphrase</div>
										<p class="mt-0.5 leading-relaxed">Combine letters, numbers, and symbols rather than reusing passwords from other tools.</p>
									</div>
								</div>
								<div class="flex items-start gap-3 p-3 rounded-xl bg-muted/35 border border-border/60">
									<ShieldCheck class="size-4 text-emerald shrink-0 mt-0.5" />
									<div>
										<div class="font-medium text-foreground">Restrict CORS domains</div>
										<p class="mt-0.5 leading-relaxed">Keep each bot's allowed website origins limited to verified client domains.</p>
									</div>
								</div>
							</div>

							<div class="pt-4 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
								<span>Current Session</span>
								<span class="inline-flex items-center gap-1.5 font-medium text-emerald">
									<span class="size-1.5 rounded-full bg-emerald"></span>
									Authenticated
								</span>
							</div>
						</CardContent>
					</Card>
				</div>
			</TabsContent>

			<!-- Tab 4: Appearance & Identifiers -->
			<TabsContent value="appearance">
				<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
					<Card class="lg:col-span-6 flex flex-col overflow-hidden">
						<CardHeader class="px-6 py-5 border-b border-border/60">
							<div class="flex items-center gap-3.5">
								<div class="size-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
									<Palette class="size-4.5" />
								</div>
								<div class="min-w-0 space-y-0.5">
									<CardTitle class="text-base">Dashboard Theme</CardTitle>
									<CardDescription>Choose between crisp light and obsidian dark modes.</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent class="p-6 flex-1 flex flex-col justify-between gap-5">
							<div class="grid grid-cols-2 gap-4">
								<button
									type="button"
									onclick={() => {
										if (theme.isDark) theme.toggle();
									}}
									class="flex flex-col gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer {!theme.isDark
										? 'border-brand bg-brand/6 ring-2 ring-brand/20'
										: 'border-border bg-muted/20 hover:bg-accent/50'}"
								>
									<div class="h-16 rounded-xl bg-[#fbfbfd] border border-black/10 p-2 flex flex-col gap-1.5">
										<div class="h-2 w-10 rounded bg-zinc-300"></div>
										<div class="flex gap-1.5 flex-1">
											<div class="w-5 rounded bg-zinc-200"></div>
											<div class="flex-1 rounded bg-white border border-black/5"></div>
										</div>
									</div>
									<div class="flex items-center gap-2 text-xs font-semibold text-foreground">
										<Sun class="size-3.5 text-amber-500" />
										<span>Light Mode</span>
									</div>
								</button>

								<button
									type="button"
									onclick={() => {
										if (!theme.isDark) theme.toggle();
									}}
									class="flex flex-col gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer {theme.isDark
										? 'border-brand bg-brand/6 ring-2 ring-brand/20'
										: 'border-border bg-muted/20 hover:bg-accent/50'}"
								>
									<div class="h-16 rounded-xl bg-[#0b1220] border border-slate-400/20 p-2 flex flex-col gap-1.5">
										<div class="h-2 w-10 rounded bg-slate-700"></div>
										<div class="flex gap-1.5 flex-1">
											<div class="w-5 rounded bg-[#0e172a]"></div>
											<div class="flex-1 rounded bg-[#111c33] border border-slate-400/10"></div>
										</div>
									</div>
									<div class="flex items-center gap-2 text-xs font-semibold text-foreground">
										<Moon class="size-3.5 text-indigo-400" />
										<span>Dark Mode</span>
									</div>
								</button>
							</div>

							<div class="pt-4 border-t border-border/60 text-[11px] text-muted-foreground">
								Theme preference is saved locally on this browser.
							</div>
						</CardContent>
					</Card>

					<Card class="lg:col-span-6 flex flex-col overflow-hidden">
						<CardHeader class="px-6 py-5 border-b border-border/60">
							<div class="flex items-center gap-3.5">
								<div class="size-10 rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
									<Copy class="size-4.5" />
								</div>
								<div class="min-w-0 space-y-0.5">
									<CardTitle class="text-base">Workspace Identifiers</CardTitle>
									<CardDescription>Reference IDs for API debugging and support tickets.</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent class="p-6 flex-1 flex flex-col justify-between gap-4">
							{#if $currentUser}
								<div class="space-y-3 text-xs">
									<div class="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-muted/35 border border-border/60">
										<span class="text-muted-foreground shrink-0">Tenant ID</span>
										<button
											type="button"
											onclick={() => copyId('tenant', $currentUser!.tenantId)}
											class="inline-flex items-center gap-2 font-mono text-[11px] text-foreground hover:text-brand cursor-pointer min-w-0"
										>
											<span class="truncate">{$currentUser.tenantId}</span>
											{#if copiedField === 'tenant'}
												<Check class="size-3.5 text-emerald shrink-0" />
											{:else}
												<Copy class="size-3.5 text-muted-foreground shrink-0" />
											{/if}
										</button>
									</div>
									<div class="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-muted/35 border border-border/60">
										<span class="text-muted-foreground shrink-0">User ID</span>
										<button
											type="button"
											onclick={() => copyId('user', $currentUser!.id)}
											class="inline-flex items-center gap-2 font-mono text-[11px] text-foreground hover:text-brand cursor-pointer min-w-0"
										>
											<span class="truncate">{$currentUser.id}</span>
											{#if copiedField === 'user'}
												<Check class="size-3.5 text-emerald shrink-0" />
											{:else}
												<Copy class="size-3.5 text-muted-foreground shrink-0" />
											{/if}
										</button>
									</div>
								</div>
							{/if}

							<div class="pt-4 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
								<span>Session Status</span>
								<span class="inline-flex items-center gap-1.5 font-medium text-emerald">
									<span class="size-1.5 rounded-full bg-emerald"></span>
									Authenticated
								</span>
							</div>
						</CardContent>
					</Card>
				</div>
			</TabsContent>
		</Tabs>
	{/if}
</div>
