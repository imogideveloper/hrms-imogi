<template>
	<!-- Otoexpert: daftar lembur milik karyawan (plan-hrms-mobile-ui.md) -->
	<BaseLayout :pageTitle="__('My Overtime')">
		<template #body>
			<div class="flex flex-col gap-5 mt-7 mb-7 p-4">
				<section class="rounded-[28px] bg-[#13204A] text-white px-4 pt-5 pb-4">
					<div class="px-1">
						<p class="m-0 text-[15px] font-bold">{{ __("Overtime this period") }}</p>
						<p class="m-0 mt-1.5 text-[48px] leading-[52px] font-extrabold tracking-tight">
							{{ homeSummary.data?.overtime_hours ?? 0 }}
							<span class="text-[20px] font-bold tracking-normal">{{ __("hours") }}</span>
						</p>
						<p v-if="homeSummary.data?.period_start" class="m-0 mb-5 text-[13px]">
							{{ formatDate(homeSummary.data.period_start) }} – {{ formatDate(homeSummary.data.period_end) }}
						</p>
					</div>
					<router-link :to="{ name: 'OvertimeFormView' }" v-slot="{ navigate }">
						<button type="button" class="box-border w-full h-14 rounded-[18px] bg-white text-[#13204A] text-[17px] font-extrabold" @click="navigate">
							{{ __("Request Overtime") }}
						</button>
					</router-link>
				</section>

				<!-- Lembur tim: hanya tampil bila ada lembur yang menunggu persetujuan user ini -->
				<div v-if="teamOvertime.data?.length" class="flex flex-col bg-white rounded-[22px]">
					<div class="flex items-center justify-between px-4 pt-3.5 pb-2.5">
						<div class="text-[17px] font-extrabold tracking-tight text-[#101828]">{{ __("Team overtime") }}</div>
						<span class="text-[11px] font-bold rounded-full px-2 py-0.5 bg-[#FDF2D9] text-[#8A5200]">
							{{ __("{0} waiting", [teamOvertime.data.length]) }}
						</span>
					</div>
					<div v-for="item in teamOvertime.data" :key="item.name" class="px-4 py-3 border-t border-[#E8ECF1]">
						<div class="flex items-start justify-between gap-3">
							<div>
								<div class="text-[15px] font-bold text-[#101828]">{{ item.employee_name }}</div>
								<div class="text-[13px] text-[#566275]">
									{{ formatDate(item.overtime_date) }} · {{ __("{0} hours", [item.total_hours]) }} · {{ sessionText(item) }}
								</div>
								<div class="text-[13px] text-[#566275]">{{ item.branch }} · {{ __(item.day_type) }}</div>
								<div v-if="item.note" class="text-[13px] text-[#566275] mt-0.5">“{{ item.note }}”</div>
							</div>
							<span class="shrink-0 text-[11px] font-bold rounded-full px-2 py-0.5" :class="stateClass(item.workflow_state)">
								{{ __(item.workflow_state) }}
							</span>
						</div>
						<div class="grid grid-cols-2 gap-2 mt-2.5">
							<Button variant="outline" :loading="acting === item.name + 'Tolak'" @click="act(item, 'Tolak')">
								{{ __("Reject") }}
							</Button>
							<Button
								variant="solid"
								class="!bg-[#0047BA] hover:!bg-[#003ea3]"
								:loading="acting === item.name + approveAction(item)"
								@click="act(item, approveAction(item))"
							>
								{{ __("Approve") }}
							</Button>
						</div>
					</div>
				</div>

				<div v-if="myOvertime.data?.length" class="flex flex-col bg-white rounded-[22px]">
					<div
						v-for="(item, index) in myOvertime.data"
						:key="item.name"
						class="flex flex-row items-center justify-between gap-3 px-4 py-3.5"
						:class="index > 0 && 'border-t border-[#E8ECF1]'"
					>
						<div class="flex flex-col gap-0.5">
							<div class="text-[15px] text-[#101828] font-bold">
								{{ formatDate(item.overtime_date) }} · {{ __("{0} hours", [item.total_hours]) }}
							</div>
							<div class="text-[13px] text-[#566275]">
								{{ __(item.day_type) }} · {{ sessionText(item) }}
							</div>
						</div>
						<span class="shrink-0 text-[11px] font-bold rounded-full px-2 py-0.5" :class="stateClass(item.workflow_state)">
							{{ __(item.workflow_state || "Draft") }}
						</span>
					</div>
				</div>

				<section v-else-if="!myOvertime.loading" class="bg-white rounded-[22px]">
					<div class="flex flex-col items-center text-center gap-1 px-4 pt-7 pb-6">
						<div class="w-[72px] h-[72px] rounded-full bg-[#EAF0FB] text-[#0047BA] grid place-items-center mb-3">
							<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500" /></svg>
						</div>
						<p class="m-0 text-[16px] leading-[22px] font-bold text-[#101828]">{{ __("No overtime yet") }}</p>
						<p class="m-0 text-[13px] leading-[18px] text-[#566275] max-w-[270px]">{{ __("Overtime requests and their approval status will show up here.") }}</p>
					</div>
				</section>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { inject, ref } from "vue"
import { onIonViewWillEnter } from "@ionic/vue"
import { createResource, call, toast } from "frappe-ui"

import BaseLayout from "@/components/BaseLayout.vue"
import { homeSummary, myOvertime } from "@/data/homeSummary"

const __ = inject("$translate")
const dayjs = inject("$dayjs")

const formatDate = (value) => dayjs(value).format("D MMM YYYY")
const formatTime = (value) => (value ? String(value).slice(0, 5).replace(":", ".") : "")

const sessionText = (item) =>
	[[item.ot1_from, item.ot1_to], [item.ot2_from, item.ot2_to]]
		.filter(([from, to]) => from && to)
		.map(([from, to]) => `${formatTime(from)}–${formatTime(to)}`)
		.join(", ")

const stateClass = (state) => {
	if (state === "Approved") return "bg-green-100 text-green-800"
	if (state === "Rejected") return "bg-red-100 text-red-800"
	if (state === "Pending Atasan" || state === "Pending HR") return "bg-yellow-100 text-yellow-800"
	return "bg-gray-100 text-gray-700"
}

// Lembur tim (atasan / HR Manager): setujui atau tolak lewat workflow yang sudah ada
const teamOvertime = createResource({ url: "imogi_payroll.api.mobile.get_team_overtime" })
const acting = ref("")
const approveAction = (item) => (item.workflow_state === "Pending HR" ? "Setujui HR" : "Setujui Atasan")

const act = (item, action) => {
	if (action === "Tolak" && !window.confirm(__("Reject overtime for {0}?", [item.employee_name]))) return
	acting.value = item.name + action
	call("imogi_payroll.api.mobile.act_on_overtime", { name: item.name, action })
		.then(() => {
			toast({
				title: __("Success"),
				text: action === "Tolak" ? __("Overtime rejected") : __("Overtime approved"),
				icon: "check-circle",
				position: "bottom-center",
				iconClasses: "text-green-500",
			})
			teamOvertime.reload()
		})
		.catch((error) => {
			toast({
				title: __("Error"),
				text: error.messages?.[0] || error.message,
				icon: "alert-circle",
				position: "bottom-center",
				iconClasses: "text-red-500",
			})
		})
		.finally(() => {
			acting.value = ""
		})
}

const load = () => {
	myOvertime.reload()
	homeSummary.reload()
	teamOvertime.reload()
}

onIonViewWillEnter(load)
</script>
