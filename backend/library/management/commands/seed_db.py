from django.core.management.base import BaseCommand
from django.db import transaction
from django.contrib.auth import get_user_model


class Command(BaseCommand):

    @transaction.atomic
    def handle(self, *args, **options):
        User = get_user_model()

        manager1 = User(
            first_name="Paweł",
            last_name="Zieliński",
            role=User.Role.MANAGER,
            is_staff=False,
            is_superuser=False,
            is_active=True,
        )
        manager1.set_password("1")
        manager1.save()

        librarian1 = User(
            first_name="Anna",
            last_name="Kowalska",
            role=User.Role.LIBRARIAN,
            is_staff=False,
            is_superuser=False,
            is_active=True,
        )
        librarian1.set_password("1")
        librarian1.save()

        reader1 = User(
            first_name="Michał",
            last_name="Woźniak",
            role=User.Role.READER,
            is_active=True,
        )
        reader1.set_password("1")
        reader1.save()

        librarian2 = User(
            first_name="Karolina",
            last_name="Nowak",
            role=User.Role.LIBRARIAN,
            is_staff=False,
            is_superuser=False,
            is_active=True,
        )
        librarian2.set_password("1")
        librarian2.save()

        reader2 = User(
            first_name="Łukasz",
            last_name="Piotrowski",
            role=User.Role.READER,
            is_active=True,
        )
        reader2.set_password("1")
        reader2.save()

        reader3 = User(
            first_name="Karolina",
            last_name="Pawlak",
            role=User.Role.READER,
            is_active=True,
        )
        reader3.set_password("1")
        reader3.save()

        librarian3 = User(
            first_name="Patrycja",
            last_name="Zięba",
            role=User.Role.LIBRARIAN,
            is_staff=False,
            is_superuser=False,
            is_active=True,
        )
        librarian3.set_password("1")
        librarian3.save()

        reader4 = User(
            first_name="Jakub",
            last_name="Szymański",
            role=User.Role.READER,
            is_active=True,
        )
        reader4.set_password("1")
        reader4.save()

        reader5 = User(
            first_name="Natalia",
            last_name="Kaczmarek",
            role=User.Role.READER,
            is_active=True,
        )
        reader5.set_password("1")
        reader5.save()

        reader6 = User(
            first_name="Tomasz",
            last_name="Dąbrowski",
            role=User.Role.READER,
            is_active=True,
        )
        reader6.set_password("1")
        reader6.save()

        reader7 = User(
            first_name="Katarzyna",
            last_name="Mazur",
            role=User.Role.READER,
            is_active=True,
        )
        reader7.set_password("1")
        reader7.save()

        reader8 = User(
            first_name="Adrian",
            last_name="Król",
            role=User.Role.READER,
            is_active=True,
        )
        reader8.set_password("1")
        reader8.save()

        reader9 = User(
            first_name="Magdalena",
            last_name="Zawadzka",
            role=User.Role.READER,
            is_active=True,
        )
        reader9.set_password("1")
        reader9.save()

        reader10 = User(
            first_name="Wojciech",
            last_name="Góra",
            role=User.Role.READER,
            is_active=True,
        )
        reader10.set_password("1")
        reader10.save()

        reader11 = User(
            first_name="Alicja",
            last_name="Borowska",
            role=User.Role.READER,
            is_active=True,
        )
        reader11.set_password("1")
        reader11.save()

        reader12 = User(
            first_name="Bartłomiej",
            last_name="Witkowski",
            role=User.Role.READER,
            is_active=True,
        )
        reader12.set_password("1")
        reader12.save()

        reader13 = User(
            first_name="Ewelina",
            last_name="Adamczyk",
            role=User.Role.READER,
            is_active=True,
        )
        reader13.set_password("1")
        reader13.save()

        reader14 = User(
            first_name="Oskar",
            last_name="Nowicki",
            role=User.Role.READER,
            is_active=True,
        )
        reader14.set_password("1")
        reader14.save()

        reader15 = User(
            first_name="Joanna",
            last_name="Piekarska",
            role=User.Role.READER,
            is_active=True,
        )
        reader15.set_password("1")
        reader15.save()

        reader16 = User(
            first_name="Marek",
            last_name="Czarnecki",
            role=User.Role.READER,
            is_active=True,
        )
        reader16.set_password("1")
        reader16.save()

        reader17 = User(
            first_name="Patrycja",
            last_name="Lis",
            role=User.Role.READER,
            is_active=True,
        )
        reader17.set_password("1")
        reader17.save()

        self.stdout.write(self.style.SUCCESS("Users created."))
