"""A controlled parallel corpus of English and French handling instructions."""
import itertools
import random

VERBS = dict(zip("move send carry bring take push pull slide".split(),
                "déplacez envoyez portez apportez prenez poussez tirez glissez".split()))
ITEMS = dict(zip("box bag folder parcel book basket tube binder".split(),
                 "boîtier sac dossier colis livre panier tube classeur".split()))
COLORS = dict(zip("red blue green black white yellow gray pink".split(),
                  "rouge bleu vert noir blanc jaune gris rose".split()))
PLACES = dict(zip("desk depot garage laboratory workshop warehouse office counter".split(),
                  "bureau dépôt garage laboratoire studio magasin secrétariat comptoir".split()))
NUMBERS = dict(zip("one two three four".split(), "un deux trois quatre".split()))


def splits():
    pairs = []
    for verb, item, color, place, number in itertools.product(
            VERBS, ITEMS, COLORS, PLACES, NUMBERS):
        src = f"{verb} the {color} {item} to {place} {number}"
        dst = f"{VERBS[verb]} le {ITEMS[item]} {COLORS[color]} vers le {PLACES[place]} {NUMBERS[number]}"
        pairs.append((src, dst))
    random.Random(17).shuffle(pairs)
    return pairs[:14000], pairs[14000:15000], pairs[15000:]


