<template>
	<BaseLayout :pageTitle="__('Leaves & Holidays')">
		<template #body>
			<div class="flex flex-col mt-7 mb-7 p-4 gap-5">
				<section v-if="primary" class="rounded-[28px] bg-[#0047BA] text-white px-4 pt-5 pb-4">
					<div class="px-1">
						<p class="m-0 text-[15px] font-bold">{{ __(primary.type, null, "Leave Type") }}</p>
						<p class="m-0 mt-1.5 mb-3 text-[48px] leading-[52px] font-extrabold tracking-tight">
							{{ primary.info.balance_leaves }}
							<span class="text-[20px] font-bold tracking-normal">{{ __("days left") }}</span>
						</p>
						<div class="h-2 rounded-full bg-white/25">
							<div class="h-2 rounded-full bg-white" :style="{ width: (primary.info.balance_percentage ?? 0) + '%' }"></div>
						</div>
						<p class="m-0 mt-2 mb-4 text-[13px]">
							{{ __("{0} of {1} days left", [primary.info.balance_leaves, primary.info.allocated_leaves]) }}
						</p>
					</div>
					<router-link :to="{ name: 'LeaveApplicationFormView' }" v-slot="{ navigate }">
						<button type="button" class="box-border w-full h-14 rounded-[18px] bg-white text-[#0047BA] text-[17px] font-extrabold" @click="navigate">
							{{ __("Request a Leave") }}
						</button>
					</router-link>
				</section>

				<section v-else class="rounded-[22px] bg-white px-4 py-5">
					<p class="m-0 text-[15px] text-[#566275]">{{ __("You have no leaves allocated") }}</p>
					<router-link :to="{ name: 'LeaveApplicationFormView' }" v-slot="{ navigate }">
						<button type="button" class="box-border w-full h-14 mt-4 rounded-[18px] bg-[#0047BA] text-white text-[17px] font-extrabold" @click="navigate">
							{{ __("Request a Leave") }}
						</button>
					</router-link>
				</section>

				<section v-if="otherTypes.length" class="rounded-[22px] bg-white px-4 pt-4 pb-1">
					<h2 class="m-0 mb-1 text-[17px] font-extrabold tracking-tight text-[#101828]">{{ __("Other leave types") }}</h2>
					<div
						v-for="(entry, idx) in otherTypes"
						:key="entry.type"
						class="flex items-center justify-between py-3.5"
						:class="idx > 0 && 'border-t border-[#E8ECF1]'"
					>
						<span class="text-[15px] font-semibold text-[#101828]">{{ __(entry.type, null, "Leave Type") }}</span>
						<span class="text-[15px] font-extrabold text-[#101828]">{{ __("{0} days", [entry.info.balance_leaves]) }}</span>
					</div>
				</section>

				<router-link
					:to="{ name: 'LeaveApplicationListView' }"
					v-slot="{ navigate }"
				>
					<div
						@click="navigate"
						class="rounded-[22px] bg-white px-4 py-3 flex items-center justify-between gap-2 cursor-pointer"
					>
						<span class="text-[14px] font-bold text-[#0047BA]">{{ __("View Leave History") }}</span>
						<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-[#0047BA]"><path d="M9 5l7 7-7 7" /></svg>
					</div>
				</router-link>

				<!-- Otoexpert: cuti tim yang menunggu persetujuan atasan ini -->
				<div v-if="pendingTeamLeaves.length">
					<div class="flex items-center gap-2 mb-2">
						<div class="text-[17px] font-extrabold tracking-tight text-[#101828]">{{ __("Needs your approval") }}</div>
						<span class="text-xs font-semibold rounded-full bg-[#EC1C24] text-white px-2 py-0.5">
							{{ pendingTeamLeaves.length }}
						</span>
					</div>
					<RequestList
						:component="markRaw(LeaveRequestItem)"
						:items="pendingTeamLeaves"
						:teamRequests="true"
					/>
				</div>
				<div>
					<div class="text-[17px] font-extrabold tracking-tight text-[#101828] mb-2">{{ __('Recent Leaves') }} </div>
					<RequestList
						:component="markRaw(LeaveRequestItem)"
						:items="myLeaves.data"
						:addListButton="true"
						listButtonRoute="LeaveApplicationListView"
					/>
				</div>
				<Holidays />
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { markRaw, computed, inject } from "vue"

import BaseLayout from "@/components/BaseLayout.vue"
import RequestList from "@/components/RequestList.vue"
import LeaveRequestItem from "@/components/LeaveRequestItem.vue"
import Holidays from "@/components/Holidays.vue"

import { myLeaves, teamLeaves, leaveBalance } from "@/data/leaves"

const __ = inject("$translate")

teamLeaves.reload()
const pendingTeamLeaves = computed(() =>
	// server sudah membatasi ke draft (docstatus 0) dengan leave_approver = user ini
	(teamLeaves.data || []).filter((leave) => leave.status === "Open")
)

// Otoexpert: jenis cuti dengan jatah terbesar tampil sebagai kartu utama (biasanya Cuti Reguler),
// sisanya (cuti khusus) ditampilkan ringkas di bawahnya (plan-hrms-mobile-ui.md)
const sortedBalance = computed(() => {
	const entries = Object.entries(leaveBalance.data || {}).map(([type, info]) => ({ type, info }))
	return entries.sort((a, b) => (b.info.allocated_leaves ?? 0) - (a.info.allocated_leaves ?? 0))
})
const primary = computed(() => sortedBalance.value[0])
const otherTypes = computed(() => sortedBalance.value.slice(1))
</script>
