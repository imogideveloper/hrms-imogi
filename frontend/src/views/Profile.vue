<template>
	<ion-page>
		<ion-content class="ion-padding" style="--background: #F3F5F8">
			<div class="flex flex-col h-screen w-screen">
				<div class="w-full sm:w-96">
					<header
						class="flex flex-row bg-white py-0 px-1 h-16 items-center border-b border-[#E4E8EE] sticky top-0 z-10"
					>
						<button type="button" aria-label="Back" class="w-11 h-11 shrink-0 grid place-items-center text-[#101828]" @click="router.back()">
							<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
						</button>
						<h2 class="text-[19px] leading-[26px] font-extrabold tracking-tight text-[#101828] m-0">{{ __("Profile") }}</h2>
					</header>

					<div class="flex flex-col mt-5 p-4">
						<!-- Profile Image -->
						<div class="flex items-center gap-4 px-1 pt-3 pb-1">
							<img
								v-if="user.data.user_image"
								class="h-20 w-20 rounded-full object-cover shrink-0"
								:src="user.data.user_image"
								:alt="user.data.first_name"
							/>
							<div
								v-else
								class="flex items-center justify-center bg-[#0047BA] text-white text-[32px] font-extrabold uppercase h-20 w-20 rounded-full shrink-0"
							>
								{{ user.data.first_name[0] }}
							</div>

							<div class="min-w-0">
								<h2 v-if="employee" class="text-[22px] leading-[28px] font-extrabold tracking-tight text-[#101828] m-0">
									{{ employee?.data?.employee_name }}
								</h2>
								<p v-if="employee" class="text-[15px] leading-[21px] font-semibold text-[#101828] m-0 mt-0.5">
									{{ employee?.data?.designation }}
								</p>
							</div>
						</div>

						<!-- Profile Links -->
						<div class="flex flex-col gap-5 my-4 w-full">
							<div class="flex flex-col bg-white rounded-[22px] px-4">
								<button
									class="flex flex-row cursor-pointer items-center gap-3.5 py-3.5 w-full bg-transparent text-left"
									:class="idx > 0 && 'border-t border-[#E8ECF1]'"
									v-for="(link, idx) in profileLinks"
									:key="link.title"
									@click="openInfoModal(link)"
								>
									<span class="w-10 h-10 shrink-0 rounded-[13px] bg-[#EAF0FB] text-[#0047BA] grid place-items-center">
										<FeatherIcon :name="link.icon" class="h-[21px] w-[21px]" />
									</span>
									<span class="flex-1 min-w-0">
										<span class="block text-[15px] font-bold text-[#101828]">{{ link.title }}</span>
										<span class="block text-[13px] leading-[18px] text-[#566275]">{{ link.subtitle }}</span>
									</span>
									<FeatherIcon name="chevron-right" class="h-[18px] w-[18px] text-[#566275] shrink-0" />
								</button>
							</div>
						</div>

						<!-- Settings -->
						<div class="flex flex-col gap-5 my-4 w-full">
							<div class="flex flex-col bg-white rounded-[22px] px-4">
								<router-link
									:to="{ name: 'Settings' }"
									class="flex flex-row items-center gap-3.5 py-3.5 w-full"
								>
									<span class="w-10 h-10 shrink-0 rounded-[13px] bg-[#EAF0FB] text-[#0047BA] grid place-items-center">
										<FeatherIcon name="settings" class="h-[21px] w-[21px]" />
									</span>
									<span class="flex-1 min-w-0">
										<span class="block text-[15px] font-bold text-[#101828]">{{ __("Settings") }}</span>
										<span class="block text-[13px] leading-[18px] text-[#566275]">{{ __("App preferences") }}</span>
									</span>
									<FeatherIcon name="chevron-right" class="h-[18px] w-[18px] text-[#566275] shrink-0" />
								</router-link>
							</div>
						</div>

						<button
							type="button"
							class="shrink-0 h-[52px] rounded-[18px] bg-transparent text-[#B3141C] text-[15px] font-bold flex items-center justify-center gap-2"
							@click="logout"
						>
							<FeatherIcon name="log-out" class="w-[18px] h-[18px]" />
							{{ __("Log Out") }}
						</button>

						<div class="flex-1 flex items-end justify-center pt-6 pb-2">
							<FrappeHRLogo style="width: 106px; height: 22px; mix-blend-mode: multiply; opacity: 0.6" />
						</div>
					</div>
				</div>
			</div>

			<ion-modal
				ref="modal"
				:is-open="isInfoModalOpen"
				@didDismiss="closeInfoModal"
				:initial-breakpoint="1"
				:breakpoints="[0, 1]"
			>
				<ProfileInfoModal
					v-if="selectedItem"
					:title="selectedItem.title"
					:data="
						selectedItem.fields.map((field) => {
							const [label, fieldtype] = getFieldInfo(field)
							return {
								fieldname: field,
								value: getFieldValue(field),
								label: label,
								fieldtype: fieldtype,
							}
						})
					"
				/>
			</ion-modal>

	</ion-content>
	</ion-page>
</template>

<script setup>
import { computed, inject, ref, watch, onMounted, onBeforeUnmount } from "vue"
import { useRouter } from "vue-router"
import { IonPage, IonContent } from "@ionic/vue"
import { FeatherIcon, createDocumentResource, createResource, toast } from "frappe-ui"

import { showErrorAlert } from "@/utils/dialogs"
import { formatCurrency } from "@/utils/formatters"

import ProfileInfoModal from "@/components/ProfileInfoModal.vue"
import FrappeHRLogo from "@/components/icons/FrappeHRLogo.vue"

import { arePushNotificationsEnabled } from "@/data/notifications"

const DOCTYPE = "Employee"

const socket = inject("$socket")
const session = inject("$session")
const user = inject("$user")
const employee = inject("$employee")
const __ = inject("$translate")

const router = useRouter()

const profileLinks = [
	{
		icon: "user",
		title: __("Employee Details"),
		subtitle: __("Identity and personal data"),
		fields: [
			"employee_name",
			"employee_number",
			"gender",
			"date_of_birth",
			"date_of_joining",
			"blood_group",
		],
	},
	{
		icon: "file",
		title: __("Company Information"),
		subtitle: __("Designation, branch, and manager"),
		fields: [
			"company",
			"department",
			"designation",
			"branch",
			"grade",
			"reports_to",
			"employment_type",
		],
	},
	{
		icon: "book",
		title: __("Contact Information"),
		subtitle: __("Phone, email, and address"),
		fields: [
			"cell_number",
			"personal_email",
			"company_email",
			"preferred_email",
		],
	},
	{
		icon: "dollar-sign",
		title: __("Salary Information"),
		subtitle: __("Bank account and salary components"),
		fields: [
			"ctc",
			"payroll_cost_center",
			"pan_number",
			"provident_fund_account",
			"salary_mode",
			"bank_name",
			"bank_ac_no",
			"ifsc_code",
			"micr_code",
			"iban",
		],
	},
]

const isInfoModalOpen = ref(false)
const selectedItem = ref(null)

const allowPushNotifications = computed(
	() =>
		window.frappe?.boot.push_relay_server_url &&
		arePushNotificationsEnabled.data
)

const openInfoModal = async (request) => {
	selectedItem.value = request
	isInfoModalOpen.value = true
}

const closeInfoModal = async (_request) => {
	isInfoModalOpen.value = false
	selectedItem.value = null
}

const employeeDoc = createDocumentResource({
	doctype: DOCTYPE,
	name: employee.data.name,
	fields: "*",
	auto: true,
	transform: (data) => {
		data.ctc = formatCurrency(data.ctc, data.salary_currency)
		return data
	},
})

const reportsToName = createResource({
	url: "hrms.api.get_reports_to_employee_name",
})

watch(
	() => employeeDoc.doc?.reports_to,
	(reports_to) => {
		if (reports_to) {
			reportsToName.submit({ employee: reports_to })
		}
	}
)

const employeeDocType = createResource({
	url: "hrms.api.get_doctype_fields",
	params: { doctype: DOCTYPE },
	auto: true,
})

const getFieldInfo = (fieldname) => {
	const field = employeeDocType.data.find(
		(field) => field.fieldname === fieldname
	)
	return [__(field?.label, null, "Employee"), field?.fieldtype]
}

const getFieldValue = (fieldname) => {
	if (fieldname === "employee_number" && !employeeDoc.doc[fieldname]) {
		return employeeDoc.doc["name"]
	}
	if (fieldname === "reports_to") {
		return reportsToName.data || employeeDoc.doc[fieldname]
	}
	return employeeDoc.doc[fieldname]
}

const logout = async () => {
	try {
		await session.logout.submit()
	} catch (e) {
		const msg = __("An error occurred while attempting to log out!")
		console.error(msg, e)
		showErrorAlert(msg)
	}
}



onMounted(() => {
	socket.emit("doctype_subscribe", DOCTYPE)
	socket.on("list_update", (data) => {
		if (data.doctype === DOCTYPE && data.name === employee.data.name) {
			employeeDoc.reload()
		}
	})
})

onBeforeUnmount(() => {
	socket.emit("doctype_unsubscribe", DOCTYPE)
	socket.off("list_update")
})
</script>
