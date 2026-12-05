import { Component, input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { MemberListItem } from '../../models/members.model';

@Component({
    selector: 'app-member-information',
    imports: [TagModule],
    templateUrl: './member-information.component.html',
    styleUrl: '../../../payments/payment-panel.css'
})
export class MemberInformationComponent {
    readonly member = input.required<Pick<MemberListItem, 'member_id' | 'name' | 'phone' | 'address'> & Partial<Pick<MemberListItem, 'id'>>>();
    readonly active = input<boolean>();
}
