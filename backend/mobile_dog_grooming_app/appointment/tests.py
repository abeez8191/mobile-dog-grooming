import base64
from datetime import datetime, timedelta
from profile.models import Customer, Dog, Groomer

from authentication.models import ApplicationUser
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Service

User = get_user_model()

# Create your tests here.
class ServiceTestCase(APITestCase):
    url = '/api/service/'
    
    @classmethod
    def setUpTestData(cls) -> None:
        cls.superuser = ApplicationUser.objects.create_superuser(email='superuser@gmail.com', password='testing123')

    def setUp(self):
        """ Add setup logic here"""
        self.data = {
            'name': 'test_service',
            'price': 50.00,
            'duration': 12.0
        }
        
        self.client.force_login(user=self.__class__.superuser)
    
    def test_inserting_new_service_should_save_to_database(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
    def test_updating_service_should_update_in_database(self):
        service = Service.objects.create(**self.data)
        self.data['name'] = 'New Name!'
        self.data['id'] = service.id
        
        response = self.client.put(f"{self.url}{self.data['id']}/", self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
    def test_inserting_service_should_return_403_if_not_superuser(self):
        self.client.logout()
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_updating_service_should_return_403_if_not_logged_in(self):
        self.client.logout()
        service = Service.objects.create(**self.data)
        self.data['name'] = 'New Name!'
        self.data['id'] = service.id
        
        response = self.client.put(f"{self.url}{self.data['id']}/", self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
    def test_inserting_new_service_as_customer_should_return_403(self):
        customers = Customer.objects.bulk_create([
            Customer(
                firstName= 'Test',
                lastName='Customer',
                street = '123 Main St',
                city = 'Omaha',
                state = 'NE',
                zipCode = '68106',
                email = 'test_customer@gmail.com',
                phoneNumber = '',
            )
        ])
        
        customer_one=User.objects.create_user('test_customer@gmail.com', 'password123', customer_id= customers[0].id)
        
        self.client.force_login(user=customer_one)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
    def test_updating_service_as_customer_should_return_403(self):
        service = Service.objects.create(**self.data)
        
        customers = Customer.objects.bulk_create([
            Customer(
                firstName= 'Test',
                lastName='Customer',
                street = '123 Main St',
                city = 'Omaha',
                state = 'NE',
                zipCode = '68106',
                email = 'test_customer@gmail.com',
                phoneNumber = '',
            )
        ])
        
        customer_one=User.objects.create_user('test_customer@gmail.com', 'password123', customer_id= customers[0].id)
        
        self.client.force_login(user=customer_one)
        self.data['name'] = 'New Name!'
        self.data['id'] = service.id
        
        response = self.client.put(f"{self.url}{self.data['id']}/", self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
            
    def test_inserting_new_service_as_groomer_should_return_403(self):
        groomer: Groomer = Groomer(
            firstName = 'Test',
            lastName = 'Groomer',
            email = 'test_groomer@example.com',
            phoneNumber = '1231231231',
            availability = "{\"sun\": {\"start\": \"08:00\", \"end\": \"17:00\"}, \"timezone\": \"American/Chicago\"}",
            biography =  'Something here', 
            photo = base64.b64decode('YmFzZTY0ZGF0YQo='), 
            photoData = 'data:image/png;base64'
        )
        
        groomers = Groomer.objects.bulk_create([groomer])
        
        groomer_one=User.objects.create_user('test_customer@gmail.com', 'password123', groomer_id= groomers[0].id)
        
        self.client.force_login(user=groomer_one)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
    def test_updating_service_as_groomer_should_return_403(self):
        service = Service.objects.create(**self.data)

        groomer: Groomer = Groomer(
            firstName = 'Test',
            lastName = 'Groomer',
            email = 'test_groomer@example.com',
            phoneNumber = '1231231231',
            availability = "{\"sun\": {\"start\": \"08:00\", \"end\": \"17:00\"}, \"timezone\": \"American/Chicago\"}",
            biography =  'Something here', 
            photo = base64.b64decode('YmFzZTY0ZGF0YQo='), 
            photoData = 'data:image/png;base64'
        )
        
        groomers = Groomer.objects.bulk_create([groomer])
        
        groomer_one=User.objects.create_user('test_customer@gmail.com', 'password123', groomer_id= groomers[0].id)
        
        self.client.force_login(user=groomer_one)
        self.data['name'] = 'New Name!'
        self.data['id'] = service.id
        
        response = self.client.put(f"{self.url}{self.data['id']}/", self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_inserting_service_should_return_same_survice_on_get(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        response = self.client.get(f"{self.url}{response.json()['id']}/", format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertAlmostEqual(response.json()['price'], self.data['price'], 0)
        self.assertAlmostEqual(response.json()['duration'], self.data['duration'], 0)

    def test_name_is_a_required_attribute(self):
        data = {
            'price': 10.0,
            'duration': 12
        }

        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_price_is_a_required_attribute(self):
        data = {
            'name': 'service_name',
            'duration': 12
        }

        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_duration_is_a_required_attribute(self):
        data = {
            'name': 'service_name',
            'price': 100.00
        }

        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_name_must_be_less_than_or_equal_to_100_chars(self):
        data = {
            'name': '',
            'price': 100.00,
            'duration': 12
        }

        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        data['name'] = 'a' * 100
        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        data['name'] += 'a'
        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # May want some 'free' services, so 0 is an okay number
    def test_price_must_be_greater_than_or_equal_to_0(self):
        data = {
            'name': 'test_service',
            'price': -1,
            'duration': 12
        }

        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        data['price'] = 0
        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        data['price'] = 1
        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    # 4 hours is longer than necessary, but is a fine enough upper limit
    def test_duration_must_be_greater_than_or_equal_to_0_and_less_than_240(self):
        data = {
            'name': 'test_service',
            'price': 10.00,
            'duration': 12
        }

        for validDuration in [12, 0, 240]:
            data['duration'] = validDuration
            response = self.client.post(self.url, data, format='json')
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        for invalidDurations in [-1, 241]:
            data['duration'] = invalidDurations
            response = self.client.post(self.url, data, format='json')
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        

class AppointmentTestCase(APITestCase):
    url = '/api/appointment/'
    data = {}
    original_data = {}
    
    @classmethod
    def setUpTestData(cls) -> None:
        customerDog: Dog = Dog(
            id = 1,
            name = 'Sammy',
            breed = 'Golden Retriever'
        )
        
        customer: Customer = Customer(
            firstName= 'Test',
            lastName='Customer',
            street = '123 Main St',
            city = 'Omaha',
            state = 'NE',
            zipCode = '68106',
            email = 'test_customer@gmail.com',
            phoneNumber = '',
        )
        
        customers = Customer.objects.bulk_create([
            Customer(
                firstName= 'Test',
                lastName='Customer',
                street = '123 Main St',
                city = 'Omaha',
                state = 'NE',
                zipCode = '68106',
                email = 'test_customer@gmail.com',
                phoneNumber = '',
            ),
            Customer(
                firstName= 'Customer',
                lastName='Two',
                street = '123 Sycamore St',
                city = 'Omaha',
                state = 'NE',
                zipCode = '68106',
                email = 'customer_two@gmail.com',
                phoneNumber = '',
            )
        ])
        
        customerDog.owner = customers[0]
        dogs = Dog.objects.bulk_create([customerDog])
        
        groomer: Groomer = Groomer(
            firstName = 'Test',
            lastName = 'Groomer',
            email = 'test_groomer@example.com',
            phoneNumber = '1231231231',
            availability = "{\"sun\": {\"start\": \"08:00\", \"end\": \"17:00\"}, \"timezone\": \"American/Chicago\"}",
            biography =  'Something here', 
            photo = base64.b64decode('YmFzZTY0ZGF0YQo='), 
            photoData = 'data:image/png;base64'
        )
        
        groomers = Groomer.objects.bulk_create([groomer])
        
        services = Service.objects.bulk_create([
            Service(name = 'Hair Cut', price=50, duration=10),
            Service(name='Dental Cleaning', price=100, duration=100)
        ])
                
        cls.original_data = {
            'customer_id': customers[0].id,
            'dog_id': dogs[0].id,
            'groomer_id': groomers[0].id,
            'datetime': timezone.now() + timedelta(hours=1),
            'service_ids': [x.id for x in services]
        }

        cls.groomer_one=User.objects.create_user('test_groomer@example.com', 'password123', groomer_id= groomers[0].id)
        cls.customer_one=User.objects.create_user('test_customer@gmail.com', 'password123', customer_id= customers[0].id)
        cls.customer_two=User.objects.create_user('customer_two@gmail.com', 'password123', customer_id= customers[1].id)

    def setUp(self):
        self.data = self.original_data.copy()
        self.client.force_login(user=self.__class__.customer_one)


    def test_inserts_new_appointment(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_inserting_appointment_for_a_different_customer_returns_403(self):
        self.client.force_login(user=self.__class__.customer_one)

        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_can_retrieve_appointments_after_creating(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        response = self.client.get(f"{self.url}{response.json()['id']}/", format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(self.data['customer_id'], response.json()['customer']['id'])
        self.assertEqual(self.data['groomer_id'], response.json()['groomer']['id'])
        self.assertEqual(self.data['datetime'], datetime.fromisoformat(response.json()['datetime']))
        self.assertEqual(self.data['service_ids'], [x['id'] for x in response.json()['services']])

    def test_customer_is_required_and_must_be_a_valid_customer_id(self):
        self.data.pop('customer_id', None)

        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.data['customer_id'] = 5

        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_groomer_is_required_and_must_be_a_valid_groomer_id(self):
        self.data.pop('groomer_id', None)
        
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.data['groomer_id'] = 5

        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_datetime_is_required_and_must_be_in_the_future(self):
        self.data.pop('datetime', None)

        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.data['datetime'] = timezone.now() - timedelta(hours=1)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_services_is_required_and_it_must_be_a_valid_service_id(self):
        self.data.pop('service_ids', None)

        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.data['service_ids'] = [10, 11]
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.data['service_ids'] = []
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)