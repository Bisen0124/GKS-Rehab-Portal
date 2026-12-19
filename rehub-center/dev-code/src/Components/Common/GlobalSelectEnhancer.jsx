import React, { useEffect, useState, useRef, useCallback } from "react";
import ReactDOM from "react-dom";

/**
 * GlobalSelectEnhancer
 * Replaces the native OS <select> popup menu across the entire portal with a
 * clean, modern custom dropdown menu while preserving 100% of native React
 * controlled <select> behavior (onChange, value, name, id, disabled, optgroups).
 */
const GlobalSelectEnhancer = () => {
  const [menuState, setMenuState] = useState(null);
  // menuState = { selectEl, rect, options, selectedValue, highlightIdx, search, openUpward }
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);
  const activeSelectRef = useRef(null);

  const closeMenu = useCallback(() => {
    if (activeSelectRef.current) {
      activeSelectRef.current.classList.remove("gks-select-open");
      activeSelectRef.current = null;
    }
    setMenuState(null);
  }, []);

  const readOptionsFromSelect = (selectEl) => {
    const items = [];
    Array.from(selectEl.children).forEach((child) => {
      if (child.tagName === "OPTGROUP") {
        items.push({ type: "group", label: child.label || "" });
        Array.from(child.children).forEach((opt) => {
          if (opt.tagName === "OPTION" && !opt.hidden) {
            items.push({
              type: "option",
              value: opt.value,
              label: opt.textContent || opt.label || opt.value,
              disabled: Boolean(opt.disabled),
            });
          }
        });
      } else if (child.tagName === "OPTION" && !child.hidden) {
        items.push({
          type: "option",
          value: child.value,
          label: child.textContent || child.label || child.value,
          disabled: Boolean(child.disabled),
        });
      }
    });
    return items;
  };

  const openForSelect = useCallback((selectEl) => {
    if (!selectEl || selectEl.disabled || selectEl.multiple) return;

    // Toggle off if clicking the same already-open select
    if (activeSelectRef.current === selectEl) {
      closeMenu();
      return;
    }

    if (activeSelectRef.current) {
      activeSelectRef.current.classList.remove("gks-select-open");
    }

    const rect = selectEl.getBoundingClientRect();
    const options = readOptionsFromSelect(selectEl);
    if (options.length === 0) return;

    const selectedValue = selectEl.value;
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedHeight = Math.min(options.length * 38 + (options.length > 8 ? 52 : 16), 310);
    const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;

    const selectableIdx = options.findIndex(
      (o) => o.type === "option" && o.value === selectedValue
    );

    activeSelectRef.current = selectEl;
    selectEl.classList.add("gks-select-open");

    setMenuState({
      selectEl,
      rect,
      options,
      selectedValue,
      highlightIdx: selectableIdx >= 0 ? selectableIdx : 0,
      search: "",
      openUpward,
    });
  }, [closeMenu]);

  const commitSelection = useCallback(
    (selectEl, nextValue) => {
      if (!selectEl) return;
      const prevValue = selectEl.value;
      closeMenu();

      if (prevValue !== nextValue) {
        const descriptor = Object.getOwnPropertyDescriptor(
          window.HTMLSelectElement.prototype,
          "value"
        );
        if (descriptor && descriptor.set) {
          descriptor.set.call(selectEl, nextValue);
        } else {
          selectEl.value = nextValue;
        }
        selectEl.dispatchEvent(new Event("input", { bubbles: true }));
        selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      }
      try {
        selectEl.focus({ preventScroll: true });
      } catch {
        // ignore
      }
    },
    [closeMenu]
  );

  // Global mousedown & keydown listeners to intercept native <select> popups
  useEffect(() => {
    const handleMouseDown = (e) => {
      // If clicking inside our custom dropdown menu, let the menu handle it
      if (menuRef.current && menuRef.current.contains(e.target)) {
        return;
      }

      const selectEl = e.target?.closest?.("select");
      if (
        selectEl &&
        e.button === 0 &&
        !selectEl.disabled &&
        !selectEl.multiple &&
        selectEl.getAttribute("data-native-select") !== "true"
      ) {
        e.preventDefault();
        try {
          selectEl.focus({ preventScroll: true });
        } catch {
          // ignore
        }
        openForSelect(selectEl);
        return;
      }

      // Clicked outside -> close if open
      if (activeSelectRef.current) {
        closeMenu();
      }
    };

    const handleKeyDown = (e) => {
      const targetSelect = e.target?.tagName === "SELECT" ? e.target : null;

      if (e.key === "Escape" && activeSelectRef.current) {
        e.preventDefault();
        const el = activeSelectRef.current;
        closeMenu();
        try {
          el.focus({ preventScroll: true });
        } catch {
          // ignore
        }
        return;
      }

      if (
        targetSelect &&
        !activeSelectRef.current &&
        !targetSelect.disabled &&
        !targetSelect.multiple &&
        targetSelect.getAttribute("data-native-select") !== "true" &&
        (e.key === " " || e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp")
      ) {
        e.preventDefault();
        openForSelect(targetSelect);
      }
    };

    const handleScrollOrResize = (e) => {
      if (!activeSelectRef.current) return;
      // Ignore scrolling inside the dropdown menu itself
      if (menuRef.current && e.target && menuRef.current.contains(e.target)) {
        return;
      }
      closeMenu();
    };

    document.addEventListener("mousedown", handleMouseDown, true);
    document.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [openForSelect, closeMenu]);

  // Focus search input (if shown) or scroll selected option into view on open
  useEffect(() => {
    if (!menuState) return;
    if (menuState.options.filter((o) => o.type === "option").length > 8 && searchInputRef.current) {
      searchInputRef.current.focus({ preventScroll: true });
    }
    const activeItem = menuRef.current?.querySelector?.(".gks-custom-select-item.is-selected");
    if (activeItem && typeof activeItem.scrollIntoView === "function") {
      activeItem.scrollIntoView({ block: "nearest" });
    }
  }, [menuState?.selectEl]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!menuState) return null;

  const { selectEl, rect, options, selectedValue, search, openUpward } = menuState;
  const optionOnlyCount = options.filter((o) => o.type === "option").length;
  const showSearch = optionOnlyCount > 8;
  const q = search.toLowerCase().trim();

  const filteredItems = q
    ? options.filter((item) =>
        item.type === "option" ? item.label.toLowerCase().includes(q) : false
      )
    : options;

  const menuWidth = Math.min(Math.max(rect.width, 190), window.innerWidth - 20);
  let left = rect.left;
  if (left + menuWidth > window.innerWidth - 10) {
    left = Math.max(10, window.innerWidth - menuWidth - 10);
  }

  const menuStyle = {
    position: "fixed",
    left: `${left}px`,
    width: `${menuWidth}px`,
    zIndex: 10060,
    ...(openUpward
      ? { bottom: `${window.innerHeight - rect.top + 6}px` }
      : { top: `${rect.bottom + 6}px` }),
  };

  return ReactDOM.createPortal(
    <div
      ref={menuRef}
      className={`gks-custom-select-menu ${openUpward ? "is-upward" : ""}`}
      style={menuStyle}
      role="listbox"
    >
      {showSearch && (
        <div className="gks-custom-select-search">
          <i className="fa fa-search gks-custom-select-search-icon" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) =>
              setMenuState((prev) => (prev ? { ...prev, search: e.target.value } : null))
            }
          />
        </div>
      )}

      <div className="gks-custom-select-list">
        {filteredItems.length === 0 ? (
          <div className="gks-custom-select-empty">No options found</div>
        ) : (
          filteredItems.map((item, idx) => {
            if (item.type === "group") {
              return (
                <div key={`grp_${idx}`} className="gks-custom-select-group">
                  {item.label}
                </div>
              );
            }
            const isSelected = String(item.value) === String(selectedValue);
            return (
              <button
                key={`opt_${idx}_${item.value}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={item.disabled}
                className={`gks-custom-select-item ${isSelected ? "is-selected" : ""} ${
                  item.disabled ? "is-disabled" : ""
                }`}
                onClick={() => {
                  if (!item.disabled) {
                    commitSelection(selectEl, item.value);
                  }
                }}
              >
                <span className="gks-custom-select-item-label">{item.label}</span>
                {isSelected && (
                  <i className="fa fa-check gks-custom-select-check" aria-hidden="true" />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>,
    document.body
  );
};

export default GlobalSelectEnhancer;
