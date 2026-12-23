/** إزاي يمسح أيقونة التطبيق القديم — المتصفح مابيسمحش للموقع يمسحها بنفسه */
export function RemoveOldSteps({ ar, ios, desktop }: { ar: boolean; ios: boolean; desktop: boolean }) {
  const steps = desktop
    ? ar
      ? ['افتح التطبيق القديم', 'من النقط ⋮ فوق اختار «إلغاء تثبيت»']
      : ['Open the old app', 'From the ⋮ menu at the top choose “Uninstall”']
    : ios
      ? ar
        ? ['ارجع للشاشة الرئيسية', 'دوس مطوّل على أيقونة تيتو القديمة', 'اختار «إزالة التطبيق» وبعدها «حذف»']
        : ['Go to your home screen', 'Press and hold the old Tito icon', 'Choose “Remove App”, then “Delete”']
      : ar
        ? ['ارجع لشاشة الموبايل', 'دوس مطوّل على أيقونة تيتو القديمة', 'اختار «إلغاء التثبيت»']
        : ['Go to your home screen', 'Press and hold the old Tito icon', 'Choose “Uninstall”'];
  return (
    <ol className="space-y-2">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-3 rounded-card border border-default bg-white p-3 text-sm font-semibold text-espresso">
          <span className="font-latin flex size-7 shrink-0 items-center justify-center rounded-full bg-gold/20">{i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}
