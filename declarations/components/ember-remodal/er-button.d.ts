import Component from '@glimmer/component';
export interface ErButtonSignature {
    Args: {
        destination?: Element | null;
        onClick: (event?: Event) => unknown;
    };
    Blocks: {
        default: [];
    };
    Element: HTMLSpanElement;
}
export default class ErButton extends Component<ErButtonSignature> {
    private handleClick;
    private auditFocusableContent;
}
//# sourceMappingURL=er-button.d.ts.map