import base64

from authentication.models import ApplicationUser
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Customer, Groomer
from .serializers import GroomerSerializer


# Create your tests here.
class GroomerTestCase(APITestCase):
    url = '/api/groomer/'
    
    @classmethod
    def setUpTestData(cls) -> None:
        cls.superuser = ApplicationUser.objects.create_superuser(email='superuser@gmail.com', password='testing123')
        cls.existing_groomer = Groomer.objects.create(
            firstName = 'Test',
            lastName = 'Groomer',
            email = 'test_groomer@gmail.com',
            phoneNumber = '1231231231',
            availability = '{"sun": {"start": "8:00", "end": "17:00"}}',
            biography = 'bio',
            photo = base64.b64decode('YmFzZTY0ZGF0YQo='),
            photoData = 'something',
        )
        cls.groomer = ApplicationUser.objects.create_user(email='test_groomer@gmail.com', password='easypassword432', groomer=cls.existing_groomer)

    def setUp(self):
        """ Add setup logic here"""
        self.data = {
            'firstName': 'Test',
            'lastName': 'Name',
            'email': 'test@example.com',
            'phoneNumber': '1234567890',
            'availability': '{"sun": {"start": "9:00 AM", "end": "5:00 PM"}}',
            'biography': 'Test Biography',
            'photo': 'YmFzZTY0ZGF0YQo=',
            'photoData': 'data:image/png;base64'
        }
        
        self.client.force_login(self.__class__.superuser)


    def test_inserting_new_groomer_should_save_to_database_if_superuser(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_inserting_new_groomer_should_return_403_if_not_superuser(self):
        self.client.logout()
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
        self.client.force_login(self.__class__.groomer)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
    def test_updating_groomer_should_succeed_if_user_is_superuser(self):
        serializer = GroomerSerializer(self.__class__.existing_groomer)
        groomer_data = serializer.data
        groomer_data['firstName'] = 'Gerome'
        
        response = self.client.put(f"{self.url}{self.__class__.existing_groomer.id}/", groomer_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
    def test_updating_groomer_should_succeed_if_user_is_updating_themself(self):        
        serializer = GroomerSerializer(self.__class__.existing_groomer)
        groomer_data = serializer.data
        groomer_data['firstName'] = 'Gerome'
        
        response = self.client.put(f"{self.url}{self.__class__.existing_groomer.id}/", groomer_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_getting_groomer_should_return_all_data_from_database(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        new_groomer_data = response.json()
        response = self.client.get(f"{self.url}{new_groomer_data['id']}/", format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), new_groomer_data)

    def test_getting_groomer_should_return_404_if_searching_for_groomer_that_is_not_themself(self):                
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        new_groomer_id = response.json()['id']
        
        self.client.force_login(self.__class__.groomer)
        response = self.client.get(f"{self.url}{new_groomer_id}/", format='json')
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        
    def test_getting_groomer_should_succeed_if_searching_for_themself(self):
        self.client.force_login(self.__class__.groomer)
        response = self.client.get(f"{self.url}{self.__class__.existing_groomer.id}/", self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
    def test_getting_all_groomers_should_succeed_if_is_superuser(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        response = self.client.get(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        self.assertTrue(len(response.json()) == 2)
        
    def test_getting_all_groomers_should_succeed_if_is_groomer_but_only_retrieve_self(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        self.client.force_login(self.__class__.groomer)
        response = self.client.get(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        self.assertTrue(len(response.json()) == 1)
        
    def test_getting_all_should_return_403_if_not_superuser_or_groomer(self):
        self.client.logout()
        response = self.client.get(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
    def test_firstName_is_required(self):
        self.data.pop('firstName', None)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_lastName_is_required(self):
        self.data.pop('lastName', None)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_email_is_required(self):
        self.data.pop('email', None)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        for emailAddress in ['', 'bad_email', 'bad_email@company', 'bad_email@company.', 'bad@test.c']:
            self.data['email'] = emailAddress
            response = self.client.post(self.url, self.data, format='json')
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST, f"{emailAddress} should not be a valid email")

    def test_phoneNumber_is_required(self):
        self.data.pop('phoneNumber', None)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        for phoneNumber in ['', 'abcdefghij', '0', '123456789', '000000000a', '00000000000']:
            self.data['phoneNumber'] = phoneNumber
            response = self.client.post(self.url, self.data, format='json')
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST, f"{phoneNumber} should not be a valid phone number")

    def test_availability_is_required(self):
        self.data.pop('availability', None)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_biography_is_required(self):
        self.data.pop('biography', None)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.data['biography'] = 'a' * 1_000
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        self.data['biography'] += 'a'
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_photo_is_required_and_it_must_be_base64_encoded(self):
        self.data.pop('photo', None)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.data['photo'] = "this isn't base 64 encoded"
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_photoData_is_required(self):
        self.data.pop('photoData', None)
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

class CustomerTestCase(APITestCase):
    url = '/api/customer/'

    @classmethod
    def setUpTestData(cls) -> None:
        cls.superuser = ApplicationUser.objects.create_superuser(email='superuser@gmail.com', password='testing123')
        cls.existing_customer = Customer.objects.create(
            firstName= 'Test',
            lastName='Customer',
            street = '123 Main St',
            city = 'Omaha',
            state = 'NE',
            zipCode = '68106',
            email = 'test_customer@gmail.com',
            phoneNumber = ''
        )
        cls.customer = ApplicationUser.objects.create_user(email='test_customer@gmail.com', password='easypassword432', customer=cls.existing_customer)
        
    def setUp(self):
        self.data = {
            'firstName': 'Customer',
            'lastName': 'Test',
            'street': '123 Main St.',
            'street2': 'Apt 12',
            'city': 'Omaha',
            'state': 'NE',
            'zipCode': '12345',
            'email': 'test@company.com',
            'phoneNumber': '4025555555',
            'dogs': []
        }
        
        self.client.force_login(self.__class__.superuser)

    # Permissions:
    # Get: superuser = all, customer=self, else=403
    def test_getting_all_customers_should_return_all_if_superadmin(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        response = self.client.get(self.url, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(len(response.json()) == 2)
    
    def test_getting_all_customers_should_return_self_if_customer(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        self.client.force_login(self.customer)
        response = self.client.get(self.url, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(len(response.json()) == 1)
        self.assertEqual(response.json()[0]['id'], self.existing_customer.id)
        
    def test_getting_all_customers_should_return_403_if_not_customer_or_superuser(self):
        self.client.logout()
        response = self.client.get(self.url, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
    def test_superuser_should_be_able_to_get_specific_customer(self):
        response = self.client.get(f"{self.url}{self.existing_customer.id}/", format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
    def test_customer_should_be_able_to_get_themself(self):
        self.client.force_login(self.customer)
        response = self.client.get(f"{self.url}{self.existing_customer.id}/", format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()['id'], self.existing_customer.id)
        
    def test_customer_should_not_be_able_to_get_another_customer(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        new_id = response.json()['id']
        
        self.client.force_login(self.customer)
        response = self.client.get(f"{self.url}{new_id}/", format='json')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        
    # Put: superuser = all, customer=self, else=403
    def test_superuser_can_update_customer(self):
        self.data['id'] = self.existing_customer.id
        response = self.client.put(f"{self.url}{self.existing_customer.id}/", self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
    def test_customer_can_update_themself(self):
        self.client.force_login(self.customer)
        response = self.client.put(f"{self.url}{self.existing_customer.id}/", self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
    def test_customer_cannot_update_another_customer(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        new_id = response.json()['id']
        
        self.client.force_login(self.customer)
        response = self.client.put(f"{self.url}{new_id}/", self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        
    def test_non_customer_gets_403_if_trying_to_update_a_customer(self):
        self.client.logout()
        response = self.client.put(f"{self.url}{self.existing_customer.id}/", self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
    # Post: all=201
    def test_anyone_can_create_a_customer(self):
        self.client.logout()
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
    
    def test_getting_customer_should_return_all_data_from_database(self):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        new_customer_data = response.json()
        response = self.client.get(f"{self.url}{new_customer_data['id']}/", format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), new_customer_data)

    def test_firstName_is_required(self):
        self.data.pop('firstName', None)
        self.assertResponseStatus(status.HTTP_400_BAD_REQUEST)

    def test_lastName_is_required(self):
        self.data.pop('lastName', None)
        self.assertResponseStatus(status.HTTP_400_BAD_REQUEST)

    def test_street_is_required(self):
        self.data.pop('street', None)
        self.assertResponseStatus(status.HTTP_400_BAD_REQUEST)

    def test_street2_is_optional(self):
        self.data.pop('street2', None)
        self.assertResponseStatus(status.HTTP_201_CREATED)

    def test_city_is_required(self):
        self.data.pop('city', None)
        self.assertResponseStatus(status.HTTP_400_BAD_REQUEST)

    def test_state_is_required_and_must_be_2_letters(self):
        self.data.pop('state', None)
        self.assertResponseStatus(status.HTTP_400_BAD_REQUEST)

        for state in ['', 'A', 'a', 'aaa', 12, 'AAA']:
            self.data['state'] = state
            self.assertResponseStatus(status.HTTP_400_BAD_REQUEST, f"{state} is not a valid state")

        for state in ['aa', 'Aa', 'aA', 'AA']:
            self.data['state'] = state
            self.assertResponseStatus(status.HTTP_201_CREATED, f"{state} is a valid state")

    def test_zipCode_is_required_and_must_be_exactly_5_digits(self):
        self.data.pop('zipCode', None)
        self.assertResponseStatus(status.HTTP_400_BAD_REQUEST)

        for zipCode in ['1234', '123456', 'abcde', '1234a']:
            self.data['zipCode'] = zipCode
            self.assertResponseStatus(status.HTTP_400_BAD_REQUEST, f"{zipCode} is not a valid zip code format")

    def test_email_is_required(self):
        self.data.pop('email', None)
        self.assertResponseStatus(status.HTTP_400_BAD_REQUEST)

        for emailAddress in ['', 'bad_email', 'bad_email@company', 'bad_email@company.', 'bad@test.c']:
            self.data['email'] = emailAddress
            self.assertResponseStatus(status.HTTP_400_BAD_REQUEST, f"{emailAddress} should not be a valid email")

    def test_phoneNumber_is_required(self):
        self.data.pop('phoneNumber', None)
        self.assertResponseStatus(status.HTTP_400_BAD_REQUEST)

        for phoneNumber in ['', 'abcdefghij', '0', '123456789', '000000000a', '00000000000']:
            self.data['phoneNumber'] = phoneNumber
            self.assertResponseStatus(status.HTTP_400_BAD_REQUEST, f"{phoneNumber} should not be a valid phone number")

    def assertResponseStatus(self, expectedStatusCode, message = ''):
        response = self.client.post(self.url, self.data, format='json')
        self.assertEqual(response.status_code, expectedStatusCode, message)