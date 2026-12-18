<template>
	<BaseLayout>
		<template #body>
			<div class="flex flex-col items-center my-7 p-4 gap-7">
				<CheckInPanel />
				<!-- Otoexpert: Quick Links diganti menu ikon + ringkasan (plan-hrms-mobile-ui.md) -->
				<!-- Belum absen masuk: hanya kartu absen, seperti Odoo -->
				<template v-if="checkinStatusKnown && !checkinRequired">
					<HomeMenu />
					<WeekAttendance />
					<HomeInfoCards />
					<RequestPanel />
				</template>
				<div v-else-if="checkinRequired" class="w-full text-center text-sm text-gray-600">
					<p>{{ __("Check in first to open the other menus.") }}</p>
					<p class="mt-5">{{ __("Not working at your branch today?") }}</p>
					<div class="mt-2 flex items-center justify-center gap-6 font-medium text-[#0047BA]">
						<router-link :to="{ name: 'LeaveApplicationFormView' }" class="py-2">
							{{ __("Request Leave") }}
						</router-link>
						<router-link :to="{ name: 'AttendanceRequestFormView' }" class="py-2">
							{{ __("Attendance correction") }}
						</router-link>
					</div>
				</div>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { inject, markRaw } from "vue"

import CheckInPanel from "@/components/CheckInPanel.vue"
import QuickLinks from "@/components/QuickLinks.vue"
import BaseLayout from "@/components/BaseLayout.vue"
import RequestPanel from "@/components/RequestPanel.vue"
import HomeMenu from "@/components/HomeMenu.vue"
import WeekAttendance from "@/components/WeekAttendance.vue"
import HomeInfoCards from "@/components/HomeInfoCards.vue"
import { checkinRequired, checkinStatusKnown } from "@/data/checkinGate"
import AttendanceIcon from "@/components/icons/AttendanceIcon.vue"
import ShiftIcon from "@/components/icons/ShiftIcon.vue"
import LeaveIcon from "@/components/icons/LeaveIcon.vue"
import ExpenseIcon from "@/components/icons/ExpenseIcon.vue"
import EmployeeAdvanceIcon from "@/components/icons/EmployeeAdvanceIcon.vue"
import SalaryIcon from "@/components/icons/SalaryIcon.vue"

const __ = inject("$translate")

const quickLinks = [
	{
		icon: markRaw(AttendanceIcon),
		title: __("Request Attendance"),
		route: "AttendanceRequestFormView",
	},
	{
		icon: markRaw(ShiftIcon),
		title: __("Request a Shift"),
		route: "ShiftRequestFormView",
	},
	{
		icon: markRaw(LeaveIcon),
		title: __("Request Leave"),
		route: "LeaveApplicationFormView",
	},
	{
		icon: markRaw(ExpenseIcon),
		title: __("Claim an Expense"),
		route: "ExpenseClaimFormView",
	},
	{
		icon: markRaw(EmployeeAdvanceIcon),
		title: __("Request an Advance"),
		route: "EmployeeAdvanceFormView",
	},
	{
		icon: markRaw(SalaryIcon),
		title: __("View Salary Slips"),
		route: "SalarySlipsDashboard",
	},
]
</script>
