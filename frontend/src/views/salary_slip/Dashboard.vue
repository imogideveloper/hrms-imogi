<template>
	<BaseLayout :pageTitle="__('Salary Slips')">
		<template #body>
			<div class="flex flex-col items-center my-7 p-4 gap-5 w-full">
				<section v-if="lastSalarySlip" class="w-full bg-white rounded-[22px] px-4 pt-5 pb-4">
					<div class="flex items-center">
						<div class="flex-1 pl-1 min-w-0">
							<p class="m-0 text-[13px] text-[#566275]">{{ __("Latest net pay") }}</p>
							<p class="m-0 mt-1 text-[30px] leading-[38px] font-extrabold tracking-tight text-[#101828]">
								{{ showAmount ? formatCurrency(lastSalarySlip.net_pay, lastSalarySlip.currency) : "Rp ••••••••" }}
							</p>
							<p class="m-0 text-[13px] text-[#566275]">
								{{ __("Period {0} – {1}", [dayjs(lastSalarySlip.start_date).format("D MMM"), dayjs(lastSalarySlip.end_date).format("D MMM YYYY")]) }}
							</p>
							<p v-if="lastSalarySlip.year_to_date" class="m-0 mt-0.5 text-[13px] text-[#566275]">
								{{ __("Year to date: {0}", [formatCurrency(lastSalarySlip.year_to_date, lastSalarySlip.currency)]) }}
							</p>
						</div>
						<button
							type="button"
							:aria-label="showAmount ? __('Hide amount') : __('Show amount')"
							class="w-12 h-12 shrink-0 rounded-full bg-transparent text-[#566275] grid place-items-center"
							@click="showAmount = !showAmount"
						>
							<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12" />
								<circle cx="12" cy="12" r="3" />
								<path v-if="!showAmount" d="M4 4l16 16" />
							</svg>
						</button>
					</div>
					<router-link :to="{ name: 'SalarySlipDetailView', params: { id: lastSalarySlip.name } }" v-slot="{ navigate }">
						<button type="button" class="box-border w-full h-14 mt-5 rounded-[18px] bg-[#0047BA] text-white text-[17px] font-extrabold" @click="navigate">
							{{ __("View details") }}
						</button>
					</router-link>
				</section>

				<section class="w-full bg-white rounded-[22px] p-4">
					<Autocomplete
						:label="__('Payroll Period')"
						class="w-full"
						:placeholder="__('Select Payroll Period')"
						v-model="selectedPeriod"
						:options="payrollPeriods.data"
					/>
				</section>

				<section class="w-full bg-white rounded-[22px]" :class="documents.data?.length ? 'px-0 pt-1' : ''">
					<h2 v-if="documents.data?.length" class="m-0 px-4 pt-3 pb-1 text-[17px] font-extrabold tracking-tight text-[#101828]">
						{{ __("All slips {0}", [periodYearLabel]) }}
					</h2>
					<div v-if="documents.data?.length" class="flex flex-col w-full">
						<div
							v-for="(link, idx) in documents.data"
							:key="link.name"
							class="px-2"
							:class="idx > 0 && 'border-t border-[#E8ECF1]'"
						>
							<router-link
								:to="{
									name: 'SalarySlipDetailView',
									params: { id: link.name },
								}"
								v-slot="{ navigate }"
							>
								<SalarySlipItem :doc="link" @click="navigate" />
							</router-link>
						</div>
					</div>

					<div v-else class="flex flex-col items-center text-center gap-1 px-4 pt-7 pb-6">
						<div class="w-[72px] h-[72px] rounded-full bg-[#EAF0FB] text-[#0047BA] grid place-items-center mb-3">
							<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h15a1 1 0 0 1 1 1v10.500a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1.500 1.500 0 0 1 1.500-1.500H17M16 13.200h.01" /></svg>
						</div>
						<p class="m-0 text-[16px] leading-[22px] font-bold text-[#101828]">{{ __("No salary slips found") }}</p>
						<p class="m-0 text-[13px] leading-[18px] text-[#566275] max-w-[270px]">{{ __("Slips for this period will show up here once payroll is processed.") }}</p>
					</div>
				</section>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { inject, ref, computed, watch, onMounted, onBeforeUnmount } from "vue"
import { Autocomplete, createListResource } from "frappe-ui"

import BaseLayout from "@/components/BaseLayout.vue"
import SalarySlipItem from "@/components/SalarySlipItem.vue"

import { formatCurrency } from "@/utils/formatters"

let selectedPeriod = ref({})
let periodsByName = ref({})

const employee = inject("$employee")
const dayjs = inject("$dayjs")
const socket = inject("$socket")
const __ = inject("$translate")

// Nominal gaji disembunyikan secara default; pilihan disimpan di perangkat ini saja
const STORAGE_KEY = "hrms:show_salary_amount"
const readPref = () => {
	try {
		return localStorage.getItem(STORAGE_KEY) === "1"
	} catch {
		return false
	}
}
const showAmountState = ref(readPref())
const showAmount = computed({
	get: () => showAmountState.value,
	set: (value) => {
		showAmountState.value = value
		try {
			localStorage.setItem(STORAGE_KEY, value ? "1" : "0")
		} catch {
			// abaikan: mode privat / storage diblokir
		}
	},
})

const payrollPeriods = createListResource({
	doctype: "Payroll Period",
	fields: ["name", "start_date", "end_date"],
	filters: {
		company: employee.data?.company,
	},
	orderBy: "start_date desc",
	auto: true,
	transform(data) {
		return data.map((period) => {
			periodsByName.value[period.name] = period
			return {
				label: getPeriodLabel(period),
				value: period.name,
			}
		})
	},
	onSuccess: (data) => {
		selectedPeriod.value = data[0]
	},
})

const documents = createListResource({
	doctype: "Salary Slip",
	fields: [
		"name",
		"start_date",
		"end_date",
		"currency",
		"gross_pay",
		"net_pay",
		"year_to_date",
	],
	filters: {
		employee: employee.data?.name,
		docstatus: 1,
	},
	orderBy: "end_date desc",
})

const lastSalarySlip = computed(() => documents.data?.[0])
const periodYearLabel = computed(() => {
	const period = periodsByName.value[selectedPeriod.value?.value]
	return period ? dayjs(period.start_date).format("YYYY") : ""
})

function getPeriodLabel(period) {
	return `${dayjs(period?.start_date).format("MMM YYYY")} - ${dayjs(
		period?.end_date
	).format("MMM YYYY")}`
}

watch(
	() => selectedPeriod.value,
	(value) => {
		let period = periodsByName.value[value?.value]
		documents.filters.start_date = [
			"between",
			[period?.start_date, period?.end_date],
		]
		documents.reload()
	}
)

onMounted(() => {
	socket.on("hrms:update_salary_slips", (data) => {
		if (data.employee === employee.data.name) {
			documents.reload()
		}
	})
})

onBeforeUnmount(() => {
	socket.off("hrms:update_salary_slips")
})
</script>
