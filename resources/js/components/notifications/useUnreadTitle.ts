import { useEffect } from 'react';

const badge = /^\(\d+\+?\) /;
let unread = 0;
let observer: MutationObserver | null = null;

function apply() {
    const prefix = unread > 0 ? `(${unread > 99 ? '99+' : unread}) ` : '';
    const wanted = prefix + document.title.replace(badge, '');
    if (document.title !== wanted) document.title = wanted;
}

// Pages set their own titles, so the count is put back whenever the title changes.
// The count lives outside React so that two mounted copies can never disagree and fight over the title.
export default function useUnreadTitle(count: number) {
    useEffect(() => {
        unread = count;
        apply();
        if (!observer) {
            observer = new MutationObserver(apply);
            observer.observe(document.head, { childList: true, subtree: true, characterData: true });
        }
    }, [count]);
    useEffect(
        () => () => {
            unread = 0;
            apply();
        },
        [],
    );
}
