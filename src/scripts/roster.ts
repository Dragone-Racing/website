interface DriverData {
  firstName: string;
  lastName: string;
  role: string;
  categories: string[];
  src: string;
  alt: string;
}

const dataElement = document.getElementById('drivers-data');
const image = document.getElementById('rImg') as HTMLImageElement | null;

if (dataElement && image) {
  const drivers: DriverData[] = JSON.parse(dataElement.textContent ?? '[]');
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.r-item[data-i]')];
  const field = (id: string) => document.getElementById(id)!;
  let current = 0;
  let swap: ReturnType<typeof setTimeout> | undefined;

  // Portraits are small: fetch them once the section gets close, so switching is instant.
  const preload = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      drivers.forEach((d) => (new Image().src = d.src));
      preload.disconnect();
    },
    { rootMargin: '400px 0px' },
  );
  preload.observe(image);

  const show = (index: number) => {
    if (index === current) return;
    current = index;
    const driver = drivers[index];
    buttons.forEach((b) => {
      const on = Number(b.dataset.i) === index;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    image.style.opacity = '0';
    clearTimeout(swap);
    swap = setTimeout(() => {
      image.src = driver.src;
      image.alt = driver.alt;
      image.style.opacity = '1';
    }, 180);
    field('rNum').textContent = String(index + 1).padStart(2, '0');
    field('rRole').textContent = driver.role;
    field('rFn').textContent = driver.firstName;
    field('rLn').textContent = driver.lastName;
    field('rCars').replaceChildren(
      ...driver.categories.map((c) => {
        const tag = document.createElement('i');
        tag.textContent = c;
        return tag;
      }),
    );
  };

  buttons.forEach((b) => {
    const go = () => show(Number(b.dataset.i));
    b.addEventListener('mouseenter', go);
    b.addEventListener('focus', go);
    b.addEventListener('click', go);
  });
}
