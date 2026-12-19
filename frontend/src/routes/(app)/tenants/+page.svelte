<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { apiFetch } from '$lib/api';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Card } from '$lib/components/ui/card';
	import {
		Dialog,
		DialogContent,
		DialogDescription,
		DialogFooter,
		DialogHeader,
		DialogTitle
	} from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Progress } from '$lib/components/ui/progress';
	import { Select } from '$lib/components/ui/select';
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow
	} from '$lib/components/ui/table';
	import { Plus, AlertCircle, Building2, Loader2, ChevronRight } from 'lucide-svelte';

	interface TenantSummary {
		id: string;
		name: string;
		slug: string;
		planTier: string;
		monthlyMessageQuota: number;
		maxKnowledgeSources: number;
		maxBots: number;
		isActive: boolean;
		botCount: number;
		messagesThisMonth: number;
		createdAtUtc: string;
	}

	let tenants = $state<TenantSummary[]>([]);
	let showProvision = $state(false);
	let creating = $state(false);
	let name = $state('');
	let planTier = $state('Starter');
	let quota = $state(1500);
	let maxSources = $state(25);
	let maxBots = $state(3);
	let adminName = $state('');
	let adminEmail = $state('');
	let adminPassword = $state('');
	let errorMsg = $state('');

	async function load() {
		try {
			tenants = await apiFetch<TenantSummary[]>('/api/admin/tenants');
		} catch (err: any) {
			errorMsg = err?.message || 'SuperAdmin access required';
		}
	}

	async function createClient(e: Event) {
		e.preventDefault();
		creating = true;
		try {
			await apiFetch('/api/admin/tenants', {
				method: 'POST',
				body: JSON.stringify({
					name,
					planTier,
					monthlyMessageQuota: Number(quota),
					maxKnowledgeSources: Number(maxSources),
					maxBots: Number(maxBots),
					adminName,
					adminEmail,
					adminPassword
				})
			});
			name = '';
			adminName = '';
			adminEmail = '';
			adminPassword = '';
			showProvision = false;
			await load();
		} finally {
			creating = false;
		}
	}

	onMount(load);
</script>

<div class="max-w-6xl mx-auto space-y-6">
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">
				SaaS Client Workspaces
			</h1>
			<p class="text-[13px] text-muted-foreground">
				Provision external client websites, inspect account details, and configure AI models &amp; API keys.
			</p>
		</div>

		{#if !errorMsg}
			<Button onclick={() => (showProvision = true)}>
				<Plus class="size-4" />
				<span>Provision Client</span>
			</Button>
		{/if}
	</div>

	{#if errorMsg}
		<div class="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-400">
			<AlertCircle class="size-4 shrink-0" />
			<span>{errorMsg}</span>
		</div>
	{:else}
		<!-- Provision Client Modal -->
		<Dialog bind:open={showProvision}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Provision New Client Workspace</DialogTitle>
					<DialogDescription>
						Create a tenant workspace and its initial administrator account.
					</DialogDescription>
				</DialogHeader>
				<form onsubmit={createClient} class="space-y-4 pt-2">
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						<div class="space-y-1.5">
							<Label for="t-name">Client Company Name *</Label>
							<Input id="t-name" bind:value={name} required placeholder="Acme Travels" />
						</div>
						<div class="space-y-1.5">
							<Label for="t-plan">Plan Tier</Label>
							<Select id="t-plan" bind:value={planTier}>
								<option value="Starter">Starter</option>
								<option value="Growth">Growth</option>
								<option value="Enterprise">Enterprise</option>
							</Select>
						</div>
					</div>
					<div class="grid grid-cols-3 gap-3">
						<div class="space-y-1.5">
							<Label for="t-quota">Monthly Msg Quota</Label>
							<Input id="t-quota" type="number" bind:value={quota} />
						</div>
						<div class="space-y-1.5">
							<Label for="t-bots">Max Bots</Label>
							<Input id="t-bots" type="number" min={1} bind:value={maxBots} />
						</div>
						<div class="space-y-1.5">
							<Label for="t-sources">Max Sources</Label>
							<Input id="t-sources" type="number" bind:value={maxSources} />
						</div>
					</div>
					<div class="space-y-1.5">
						<Label for="t-aname">Client Admin Name *</Label>
						<Input id="t-aname" bind:value={adminName} required placeholder="Support Admin" />
					</div>
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						<div class="space-y-1.5">
							<Label for="t-aemail">Client Admin Email *</Label>
							<Input id="t-aemail" type="email" bind:value={adminEmail} required placeholder="admin@client.com" />
						</div>
						<div class="space-y-1.5">
							<Label for="t-apass">Temp Password *</Label>
							<Input id="t-apass" type="password" bind:value={adminPassword} required placeholder="••••••••" />
						</div>
					</div>
					<DialogFooter class="pt-2">
						<Button type="button" variant="outline" onclick={() => (showProvision = false)}>
							Cancel
						</Button>
						<Button type="submit" disabled={creating}>
							{#if creating}
								<Loader2 class="size-4 animate-spin" />
								<span>Provisioning...</span>
							{:else}
								<span>Provision Client</span>
							{/if}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>

		<Card class="overflow-hidden">
			<Table>
				<TableHeader>
					<TableRow class="hover:bg-transparent">
						<TableHead>Company</TableHead>
						<TableHead>Plan</TableHead>
						<TableHead>Bots</TableHead>
						<TableHead>Monthly Usage</TableHead>
						<TableHead>Status</TableHead>
						<TableHead class="w-10"></TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{#each tenants as t}
						<TableRow
							class="cursor-pointer group"
							onclick={() => goto(`/tenants/${t.id}`)}
						>
							<TableCell>
								<a
									href="/tenants/{t.id}"
									onclick={(e) => e.stopPropagation()}
									class="flex items-center gap-2.5"
								>
									<div class="size-8 rounded-xl bg-fuchsia-500/12 flex items-center justify-center text-fuchsia-600 dark:text-fuchsia-400 shrink-0">
										<Building2 class="size-4" />
									</div>
									<div>
										<div class="font-semibold text-foreground group-hover:text-brand transition-colors">
											{t.name}
										</div>
										<div class="text-[11px] text-muted-foreground font-mono">{t.slug}</div>
									</div>
								</a>
							</TableCell>
							<TableCell>
								<Badge variant="outline">{t.planTier}</Badge>
							</TableCell>
							<TableCell class="tabular-nums font-medium">
								{t.botCount} <span class="text-xs font-normal text-muted-foreground">/ {t.maxBots}</span>
							</TableCell>
							<TableCell class="min-w-[180px]">
								<div class="space-y-1.5">
									<div class="text-xs font-mono tabular-nums text-foreground">
										{t.messagesThisMonth.toLocaleString()} / {t.monthlyMessageQuota.toLocaleString()}
									</div>
									<Progress value={t.messagesThisMonth} max={t.monthlyMessageQuota} indicatorClass="bg-brand" />
								</div>
							</TableCell>
							<TableCell>
								<Badge variant={t.isActive ? 'success' : 'destructive'}>
									{t.isActive ? 'Active' : 'Suspended'}
								</Badge>
							</TableCell>
							<TableCell class="text-right">
								<ChevronRight class="size-4 text-muted-foreground/70 group-hover:text-foreground group-hover:translate-x-0.5 transition-all ml-auto" />
							</TableCell>
						</TableRow>
					{:else}
						<TableRow>
							<TableCell colspan={6} class="py-10 text-center text-xs text-muted-foreground">
								No client workspaces provisioned yet.
							</TableCell>
						</TableRow>
					{/each}
				</TableBody>
			</Table>
		</Card>
	{/if}
</div>
