import { useRef, useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Menu, X } from 'lucide-react';

import { getParentPath, menuList } from 'constants/common';

const Header = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const activePath = getParentPath(router.route);

  const closeMenu = () => {
    setMenuOpen(false);
    menuToggle.current?.focus();
  };

  const handleMenuKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !menuOpen) return;
    event.preventDefault();
    closeMenu();
  };

  return (
    <>
      <div className="sm:hidden fixed top-0 z-50 w-full bg-primary/30 backdrop-blur-md border-b border-base-200 h-14 flex items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <Image
            alt="yuan"
            src="/yuan.png"
            width={24}
            height={21}
            style={{ width: 24, height: 21 }}
          />
          <span className="text-primary-content font-normal text-lg" style={{ fontFamily: '"Gloria Hallelujah", cursive', WebkitTextStroke: '0.3px' }}>Jeserlin</span>
        </div>
        <button
          ref={menuToggle}
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          onKeyDown={handleMenuKeyDown}
          className="p-2 rounded-lg text-gray-dark hover:bg-base-200 transition-colors"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div
        id="mobile-navigation"
        inert={!menuOpen}
        className={`sm:hidden fixed top-14 left-0 right-0 z-40 bg-[#ede8e0] border-b border-base-200 transition-all duration-300 overflow-hidden ${
          menuOpen ? 'max-h-80 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <nav aria-label="Mobile navigation" className="px-3 py-2">
          <ul className="flex flex-col gap-1" style={{ listStyleType: 'none', paddingLeft: 0 }}>
            {menuList.map(({ image, text, path }) => {
              const isSelected = path === activePath;
              return (
                <li key={text}>
                  <Link
                    href={path}
                    onClick={() => setMenuOpen(false)}
                    onKeyDown={handleMenuKeyDown}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                      isSelected
                        ? 'bg-primary/20 text-base-content'
                        : 'text-gray-dark hover:bg-base-200 hover:text-base-content'
                    }`}
                    aria-current={isSelected ? 'page' : undefined}
                  >
                    <span className={`transition-colors duration-200 ${isSelected ? 'text-secondary-content' : ''}`}>
                      {image()}
                    </span>
                    {text}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {menuOpen && (
        <button
          type="button"
          className="sm:hidden fixed inset-0 z-30 bg-black/20 backdrop-blur-sm"
          onClick={closeMenu}
          onKeyDown={handleMenuKeyDown}
          aria-label="Close navigation menu"
        />
      )}
    </>
  );
};

export default Header;
