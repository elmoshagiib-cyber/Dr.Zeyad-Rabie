/** سلك مزدوج معدن زي النوت الحقيقية: سنّة بحلقتين داخلة في خرم الورق، وعمود السلك ورا الورقة */
const tooth = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="46" height="52" viewBox="0 0 46 52" fill="none" stroke-linecap="round">
<rect x="10" y="35" width="26" height="13" rx="4" fill="#08060F"/><path d="M13 47.600H33" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="1.400"/>
${[17, 29].map((x) => `<path d="M${x + 1.600} 41V15" stroke="#000000" stroke-opacity=".22" stroke-width="5"/><path d="M${x} 41V13C${x} 6 ${x + (x < 20 ? -5 : 5)} 4 ${x + (x < 20 ? -6 : 6)} 9" stroke="#4B4B55" stroke-width="5.600"/><path d="M${x} 41V13C${x} 6 ${x + (x < 20 ? -5 : 5)} 4 ${x + (x < 20 ? -6 : 6)} 9" stroke="#A9A9B5" stroke-width="3.800"/><path d="M${x - 0.900} 39V13C${x - 0.900} 9 ${x + (x < 20 ? -2 : 2)} 6.600 ${x + (x < 20 ? -4 : 3)} 6.400" stroke="#FFFFFF" stroke-width="1.300"/>`).join("")}
<path d="M12 40.500H34" stroke="#08060F" stroke-width="3.500" stroke-linecap="butt"/></svg>`);
export const Wire = () => (
  <><i className="absolute inset-x-1 top-[8px] block h-[6px] rounded-full" style={{ background: "#6E6E7A", boxShadow: "inset 0 1.5px 0 #D6D6DE, inset 0 -1.5px 0 #45454F" }} /><i className="absolute inset-0 block" style={{ backgroundImage: `url("data:image/svg+xml,${tooth}")`, backgroundRepeat: "space no-repeat", backgroundSize: "46px 52px" }} /></>
);
