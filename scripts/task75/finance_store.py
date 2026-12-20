"""Task75 finance-only checkpoint transfer. No automatic jobs or production cutover."""

from bundle import encrypted, load, local, persist
from finance_chain import next_segment, protected_objects, start_chain, verify_chain
from replicate import retry
from vault import digest, encode, require


FORMAT = "task75.finance.manifest.v1"


def _manifest(pin, read, keys):
    data = load(pin, read, keys)
    require(data["format"] == FORMAT and isinstance(data["segments"], list), "manifest")
    return data["index"], data["segments"], data["tip"]


def _save(index, segments, keys):
    tip = segments[-1] if segments else index
    verify_chain(index, segments, tip, local, keys)
    pin = persist(encrypted({
        "format": FORMAT, "index": index, "segments": segments, "tip": tip,
    }, keys))
    require(_manifest(pin, local, keys) == (index, segments, tip), "local manifest")
    return pin


def prepare_base(root_id, keys):
    """Create the initial pin from an independently confirmed v3 daily root."""
    return _save(persist(start_chain(root_id, local, keys)), [], keys)


def prepare_hour(previous_pin, snapshot, keys):
    """Append to a trusted previous pin. Persist the returned pin before transfer."""
    index, segments, tip = _manifest(previous_pin, local, keys)
    segment = next_segment(index, segments, tip, snapshot, local, keys)
    return _save(index, [*segments, persist(segment)], keys)


def dependencies(pin, read, keys):
    """These objects must all remain available for the lifetime of this pin."""
    index, segments, tip = _manifest(pin, read, keys)
    return protected_objects(index, segments, tip, read, keys) | {pin}


def _marker(pin):
    return encode({"format": FORMAT, "root": pin})


def _verify(pin, read, keys):
    index, segments, tip = _manifest(pin, read, keys)
    return verify_chain(index, segments, tip, read, keys)


def recover(store, pin, keys):
    """Verify using only the remote store and an independently supplied pin."""
    require(isinstance(pin, str) and len(pin) == 64 and all(c in "0123456789abcdef" for c in pin),
            "pin")
    require(retry(lambda: store.read(pin + ".complete")) == _marker(pin), "incomplete")
    return _verify(pin, lambda name: retry(lambda: store.read(name)), keys)


def publish(store, pin, keys):
    # The same encrypted bytes and pin are reused after interruption. Existing
    # store.put implementations reject conflicts instead of overwriting objects.
    names = dependencies(pin, local, keys)
    for name in sorted(names - {pin}) + [pin]:
        data = local(name)
        require(digest(data) == name, "local object")
        retry(lambda: store.put(name, data))
    report = _verify(pin, lambda name: retry(lambda: store.read(name)), keys)
    marker = _marker(pin)
    retry(lambda: store.put(pin + ".complete", marker))
    require(retry(lambda: store.read(pin + ".complete")) == marker, "marker")
    return report


def publish_pair(pin, keys, stores):
    """Both destinations must verify this exact pin. Never advance a production cursor."""
    require(set(stores) == {"R2", "Drive"}, "destinations")
    receipts = {}
    used = []
    for name, factory in stores.items():
        try:
            store = factory()
            require(all(store is not previous for previous in used), "duplicate store")
            used.append(store)
            receipts[name] = publish(store, pin, keys)
        except Exception:  # Never return upstream errors or secrets to the operator.
            receipts[name] = None
    ok = receipts["R2"] is not None and receipts["R2"] == receipts["Drive"]
    return {"verified": ok, "copies": receipts, "promotion": False}
